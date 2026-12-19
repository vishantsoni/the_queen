import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';
import type { Role } from '@prisma/client';

const ALLOWED_ROLES: Role[] = [
  'SUPER_ADMIN',
  'MANAGER',
  'RECEPTIONIST',
  'STYLIST',
  'CUSTOMER',
  'AFFILIATE',
];

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const detailId = req.nextUrl.searchParams.get('detailId')?.trim();
    if (detailId) {
      const targetUser = await prisma.user.findUnique({
        where: { id: detailId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          specialty: true,
          isActive: true,
          createdAt: true,
          affiliateProfile: {
            select: {
              id: true,
              referralCode: true,
              instagramHandle: true,
              commissionRate: true,
              totalEarningsInr: true,
              pendingPayoutInr: true,
              isApproved: true,
            },
          },
          customerPackages: {
            include: { package: { select: { id: true, name: true, packagePriceInr: true } } },
            orderBy: { createdAt: 'desc' },
          },
          customerAppointments: {
            include: {
              service: { select: { name: true } },
              package: { select: { name: true } },
              stylist: { select: { name: true } },
            },
            orderBy: { scheduledAt: 'desc' },
            take: 25,
          },
        },
      });

      if (!targetUser) {
        return NextResponse.json({ error: 'User not found.' }, { status: 404 });
      }
      if (session.role === 'RECEPTIONIST' && targetUser.role !== 'CUSTOMER') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      const invoices = await prisma.invoice.findMany({
        where: {
          OR: [
            { customerId: targetUser.id },
            { customerPhone: targetUser.phone },
          ],
        },
        include: {
          items: true,
          stylist: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      const totalSpentInr = invoices.reduce((sum, inv) => sum + inv.totalInr, 0);

      return NextResponse.json({
        user: targetUser,
        invoices,
        stats: {
          totalSpentInr,
          invoicesCount: invoices.length,
          appointmentsCount: targetUser.customerAppointments.length,
          activePackagesCount: targetUser.customerPackages.filter((p) => p.status === 'ACTIVE').length,
        },
      });
    }

    const search = req.nextUrl.searchParams.get('q')?.trim() || '';
    const roleParam = req.nextUrl.searchParams.get('role')?.trim().toUpperCase() || '';

    const whereClause: {
      role?: Role | { in: Role[] };
      OR?: Array<{ name?: { contains: string; mode: 'insensitive' }; phone?: { contains: string }; email?: { contains: string; mode: 'insensitive' } }>;
    } = {};

    if (session.role === 'RECEPTIONIST') {
      whereClause.role = 'CUSTOMER';
    } else if (roleParam === 'STAFF') {
      whereClause.role = { in: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST', 'STYLIST'] };
    } else if (ALLOWED_ROLES.includes(roleParam as Role)) {
      whereClause.role = roleParam as Role;
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, roleGroups] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          specialty: true,
          isActive: true,
          createdAt: true,
          affiliateProfile: {
            select: {
              referralCode: true,
              commissionRate: true,
              totalEarningsInr: true,
              isApproved: true,
            },
          },
          customerInvoices: {
            select: { totalInr: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
          },
          _count: {
            select: {
              customerAppointments: true,
              customerInvoices: true,
              customerPackages: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 250,
      }),
      prisma.user.groupBy({
        by: ['role'],
        _count: { role: true },
      }),
    ]);

    const countByRole: Record<string, number> = {};
    let totalUsers = 0;
    for (const g of roleGroups) {
      countByRole[g.role] = g._count.role;
      totalUsers += g._count.role;
    }

    const enrichedUsers = users.map((u) => {
      const totalSpentInr = u.customerInvoices.reduce((s, inv) => s + inv.totalInr, 0);
      const lastVisitAt = u.customerInvoices[0]?.createdAt || null;
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        specialty: u.specialty,
        isActive: u.isActive,
        createdAt: u.createdAt,
        affiliateProfile: u.affiliateProfile,
        totalSpentInr,
        lastVisitAt,
        counts: u._count,
      };
    });

    return NextResponse.json({
      summary: {
        totalUsers,
        customers: countByRole.CUSTOMER || 0,
        affiliates: countByRole.AFFILIATE || 0,
        stylists: countByRole.STYLIST || 0,
        staffAndAdmins:
          (countByRole.SUPER_ADMIN || 0) +
          (countByRole.MANAGER || 0) +
          (countByRole.RECEPTIONIST || 0) +
          (countByRole.STYLIST || 0),
      },
      users: enrichedUsers,
    });
  } catch (error) {
    console.error('GET /api/admin/users failed:', error);
    return NextResponse.json({ error: 'Unable to load users.' }, { status: 500 });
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
      role?: unknown;
      specialty?: unknown;
    };

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '').slice(-10) : '';
    const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase() : null;
    const requestedRole = (typeof body.role === 'string' ? body.role.toUpperCase() : 'CUSTOMER') as Role;
    const specialty = typeof body.specialty === 'string' ? body.specialty.trim() || null : null;

    if (!name || phone.length !== 10) {
      return NextResponse.json(
        { error: 'Full name and a valid 10-digit mobile number are required.' },
        { status: 400 }
      );
    }

    let role: Role = ALLOWED_ROLES.includes(requestedRole) ? requestedRole : 'CUSTOMER';
    if (session.role === 'RECEPTIONIST') {
      role = 'CUSTOMER';
    } else if (session.role === 'MANAGER' && ['SUPER_ADMIN', 'MANAGER'].includes(role)) {
      return NextResponse.json(
        { error: 'Only Super Admin can create Manager or Super Admin accounts.' },
        { status: 403 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      return NextResponse.json(
        { error: `A user with mobile +91 ${phone} already exists (${existing.name}).` },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: { name, phone, email, role, specialty },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        specialty: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/users failed:', error);
    return NextResponse.json({ error: 'Unable to create user.' }, { status: 500 });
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
      name?: unknown;
      email?: unknown;
      isActive?: unknown;
      role?: unknown;
      specialty?: unknown;
    };

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!id) return NextResponse.json({ error: 'User ID required.' }, { status: 400 });

    const data: {
      name?: string;
      email?: string | null;
      isActive?: boolean;
      role?: Role;
      specialty?: string | null;
    } = {};

    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim();
    if (body.email !== undefined) {
      data.email = typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase() : null;
    }
    if (typeof body.isActive === 'boolean') data.isActive = body.isActive;
    if (body.specialty !== undefined) {
      data.specialty = typeof body.specialty === 'string' ? body.specialty.trim() || null : null;
    }
    if (typeof body.role === 'string') {
      const nextRole = body.role.toUpperCase() as Role;
      if (ALLOWED_ROLES.includes(nextRole)) {
        if (session.role !== 'SUPER_ADMIN' && ['SUPER_ADMIN', 'MANAGER'].includes(nextRole)) {
          return NextResponse.json(
            { error: 'Only Super Admin can assign Manager or Super Admin roles.' },
            { status: 403 }
          );
        }
        data.role = nextRole;
      }
    }

    const existingTarget = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!existingTarget) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    if (session.role !== 'SUPER_ADMIN' && ['SUPER_ADMIN', 'MANAGER'].includes(existingTarget.role)) {
      return NextResponse.json(
        { error: 'Only Super Admin can modify Manager or Super Admin accounts.' },
        { status: 403 }
      );
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        specialty: true,
        isActive: true,
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error('PATCH /api/admin/users failed:', error);
    return NextResponse.json({ error: 'Unable to update user.' }, { status: 500 });
  }
}
