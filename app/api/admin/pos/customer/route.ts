import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const rawPhone = req.nextUrl.searchParams.get('phone') || '';
    const phone = rawPhone.replace(/\D/g, '').slice(-10);

    if (phone.length !== 10) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { phone },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ found: false, phone, customer: null });
    }

    const [invoices, appointmentsCount, activePackages] = await Promise.all([
      prisma.invoice.findMany({
        where: {
          OR: [{ customerId: user.id }, { customerPhone: phone }],
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          invoiceNumber: true,
          totalInr: true,
          paymentMethod: true,
          affiliateCode: true,
          createdAt: true,
        },
      }),
      prisma.appointment.count({ where: { customerId: user.id } }),
      prisma.customerPackage.count({ where: { customerId: user.id, status: 'ACTIVE' } }),
    ]);

    const agg = await prisma.invoice.aggregate({
      where: { OR: [{ customerId: user.id }, { customerPhone: phone }] },
      _sum: { totalInr: true },
      _count: { id: true },
    });

    return NextResponse.json({
      found: true,
      phone,
      customer: {
        ...user,
        totalSpentInr: agg._sum.totalInr || 0,
        invoicesCount: agg._count.id || 0,
        appointmentsCount,
        activePackages,
        recentInvoices: invoices,
      },
    });
  } catch (error) {
    console.error('GET /api/admin/pos/customer failed:', error);
    return NextResponse.json({ error: 'Unable to look up customer.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      name?: unknown;
      phone?: unknown;
      email?: unknown;
    };

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '').slice(-10) : '';
    const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase() : null;

    if (!name || phone.length !== 10) {
      return NextResponse.json(
        { error: 'Client name and 10-digit mobile number are required.' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      return NextResponse.json({
        created: false,
        customer: {
          id: existing.id,
          name: existing.name,
          email: existing.email,
          phone: existing.phone,
          role: existing.role,
          totalSpentInr: 0,
          invoicesCount: 0,
          appointmentsCount: 0,
          activePackages: 0,
          recentInvoices: [],
        },
      });
    }

    const customer = await prisma.user.create({
      data: {
        name,
        phone,
        email,
        role: 'CUSTOMER',
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        created: true,
        customer: {
          ...customer,
          totalSpentInr: 0,
          invoicesCount: 0,
          appointmentsCount: 0,
          activePackages: 0,
          recentInvoices: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/admin/pos/customer failed:', error);
    return NextResponse.json({ error: 'Unable to create customer.' }, { status: 500 });
  }
}
