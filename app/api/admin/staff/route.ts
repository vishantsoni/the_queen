import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, hashPassword, STAFF_ROLES, verifyMutationOrigin } from '@/lib/auth';
import type { Role } from '@prisma/client';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER', 'STYLIST'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const [staff, invoices, appointments] = await Promise.all([
      prisma.user.findMany({
        where: { role: { in: STAFF_ROLES } },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          specialty: true,
          commissionRate: true,
          monthlyTarget: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: [{ role: 'asc' }, { name: 'asc' }],
      }),
      prisma.invoice.findMany({
        select: { stylistId: true, totalInr: true },
      }),
      prisma.appointment.findMany({
        select: { stylistId: true, status: true },
      }),
    ]);

    const staffReport = staff.map((member) => {
      const memberInvoices = invoices.filter((i) => i.stylistId === member.id);
      const revenueInr = memberInvoices.reduce((s, i) => s + i.totalInr, 0);
      const completedAppointments = appointments.filter(
        (a) => a.stylistId === member.id && a.status !== 'CANCELLED'
      ).length;
      const commissionEarnedInr = Math.round((revenueInr * member.commissionRate) / 100);
      const targetPct = Math.min(100, Math.round((revenueInr / Math.max(1, member.monthlyTarget)) * 100));

      return {
        ...member,
        revenueInr,
        servicesCount: memberInvoices.length + completedAppointments,
        commissionEarnedInr,
        targetPct,
      };
    });

    return NextResponse.json({ staff: staffReport });
  } catch (error) {
    console.error('GET /api/admin/staff failed:', error);
    return NextResponse.json({ error: 'Unable to load staff report.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      name?: unknown;
      phone?: unknown;
      email?: unknown;
      role?: unknown;
      specialty?: unknown;
      commissionRate?: unknown;
      monthlyTarget?: unknown;
      password?: unknown;
    };

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '').slice(-10) : '';
    const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase() : null;
    const role = (typeof body.role === 'string' ? body.role.toUpperCase() : 'STYLIST') as Role;
    const specialty = typeof body.specialty === 'string' ? body.specialty.trim() : null;
    const commissionRate = Math.max(0, Number(body.commissionRate) || 15);
    const monthlyTarget = Math.max(10000, Math.round(Number(body.monthlyTarget) || 250000));
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || phone.length !== 10 || !STAFF_ROLES.includes(role)) {
      return NextResponse.json(
        { error: 'Valid name, 10-digit mobile, and staff role are required.' },
        { status: 400 }
      );
    }

    if (role === 'SUPER_ADMIN' && session.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Only Super Admin can add Super Admin accounts.' }, { status: 403 });
    }

    const passwordHash = password.length >= 8 ? await hashPassword(password) : null;

    const member = await prisma.user.create({
      data: {
        name,
        phone,
        email,
        role,
        specialty,
        commissionRate,
        monthlyTarget,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        specialty: true,
        commissionRate: true,
        monthlyTarget: true,
        isActive: true,
      },
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/staff failed:', error);
    return NextResponse.json({ error: 'Unable to create staff member.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      id?: unknown;
      isActive?: unknown;
      commissionRate?: unknown;
      monthlyTarget?: unknown;
    };
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!id) return NextResponse.json({ error: 'Staff ID required.' }, { status: 400 });

    const member = await prisma.user.update({
      where: { id },
      data: {
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
        ...(typeof body.commissionRate === 'number' ? { commissionRate: body.commissionRate } : {}),
        ...(typeof body.monthlyTarget === 'number' ? { monthlyTarget: Math.round(body.monthlyTarget) } : {}),
      },
      select: {
        id: true,
        name: true,
        role: true,
        isActive: true,
        commissionRate: true,
        monthlyTarget: true,
      },
    });

    return NextResponse.json({ member });
  } catch (error) {
    console.error('PATCH /api/admin/staff failed:', error);
    return NextResponse.json({ error: 'Unable to update staff member.' }, { status: 500 });
  }
}
