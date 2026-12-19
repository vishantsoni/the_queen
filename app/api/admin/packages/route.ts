import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';
import { slugify } from '@/lib/format';
import type { CommissionType, PackageChannel } from '@prisma/client';

const ALLOWED_CHANNELS: PackageChannel[] = ['WEBSITE', 'AFFILIATE', 'BOTH'];
const ALLOWED_COMMISSION_TYPES: CommissionType[] = ['PERCENTAGE', 'FLAT'];

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const [packages, services] = await Promise.all([
      prisma.package.findMany({
        include: {
          items: { include: { service: true } },
          _count: { select: { appointments: true, customerPackages: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.service.findMany({
        where: { isActive: true },
        include: { category: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return NextResponse.json({ packages, services });
  } catch (error) {
    console.error('GET /api/admin/packages failed:', error);
    return NextResponse.json({ error: 'Unable to load packages.' }, { status: 500 });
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
      description?: unknown;
      regularPriceInr?: unknown;
      packagePriceInr?: unknown;
      validityDays?: unknown;
      totalSittings?: unknown;
      channel?: unknown;
      affiliateCommissionType?: unknown;
      affiliateCommissionValue?: unknown;
      badgeText?: unknown;
      isFeatured?: unknown;
      serviceIds?: unknown;
    };

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const regularPriceInr = Math.max(0, Math.round(Number(body.regularPriceInr) || 0));
    const packagePriceInr = Math.max(0, Math.round(Number(body.packagePriceInr) || 0));
    const validityDays = Math.max(1, Math.round(Number(body.validityDays) || 90));
    const totalSittings = Math.max(1, Math.round(Number(body.totalSittings) || 1));
    const rawChannel = (typeof body.channel === 'string' ? body.channel.toUpperCase() : 'BOTH') as PackageChannel;
    const channel = ALLOWED_CHANNELS.includes(rawChannel) ? rawChannel : 'BOTH';
    const rawCommType = (
      typeof body.affiliateCommissionType === 'string'
        ? body.affiliateCommissionType.toUpperCase()
        : 'PERCENTAGE'
    ) as CommissionType;
    const affiliateCommissionType = ALLOWED_COMMISSION_TYPES.includes(rawCommType)
      ? rawCommType
      : 'PERCENTAGE';
    const affiliateCommissionValue = Math.max(0, Number(body.affiliateCommissionValue) || 0);
    const badgeText = typeof body.badgeText === 'string' ? body.badgeText.trim() || null : null;
    const serviceIds = Array.isArray(body.serviceIds)
      ? Array.from(new Set(body.serviceIds.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)))
      : [];

    if (!name || packagePriceInr <= 0) {
      return NextResponse.json(
        { error: 'Package name and valid price are required.' },
        { status: 400 }
      );
    }

    const slug = `${slugify(name) || 'package'}-${Date.now().toString(36).slice(-4)}`;

    const pkg = await prisma.package.create({
      data: {
        name,
        slug,
        description: description || 'Curated luxury ritual suite.',
        regularPriceInr: Math.max(regularPriceInr, packagePriceInr),
        packagePriceInr,
        validityDays,
        totalSittings,
        channel,
        affiliateCommissionType,
        affiliateCommissionValue,
        badgeText,
        isFeatured: Boolean(body.isFeatured),
        items: {
          create: serviceIds.map((serviceId) => ({ serviceId, quantity: 1 })),
        },
      },
      include: {
        items: { include: { service: true } },
        _count: { select: { appointments: true, customerPackages: true } },
      },
    });

    return NextResponse.json({ pkg }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/packages failed:', error);
    return NextResponse.json({ error: 'Unable to create package.' }, { status: 500 });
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
      description?: unknown;
      regularPriceInr?: unknown;
      packagePriceInr?: unknown;
      validityDays?: unknown;
      totalSittings?: unknown;
      channel?: unknown;
      affiliateCommissionType?: unknown;
      affiliateCommissionValue?: unknown;
      badgeText?: unknown;
      isFeatured?: unknown;
      isActive?: unknown;
      serviceIds?: unknown;
    };

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!id) return NextResponse.json({ error: 'Package ID required.' }, { status: 400 });

    const data: {
      name?: string;
      description?: string;
      regularPriceInr?: number;
      packagePriceInr?: number;
      validityDays?: number;
      totalSittings?: number;
      channel?: PackageChannel;
      affiliateCommissionType?: CommissionType;
      affiliateCommissionValue?: number;
      badgeText?: string | null;
      isFeatured?: boolean;
      isActive?: boolean;
    } = {};

    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim();
    if (typeof body.description === 'string') {
      data.description = body.description.trim() || 'Curated luxury ritual suite.';
    }
    if (body.packagePriceInr !== undefined) {
      const price = Math.round(Number(body.packagePriceInr));
      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json({ error: 'Package price must be greater than ₹0.' }, { status: 400 });
      }
      data.packagePriceInr = price;
    }
    if (body.regularPriceInr !== undefined) {
      data.regularPriceInr = Math.max(0, Math.round(Number(body.regularPriceInr) || 0));
    }
    if (body.validityDays !== undefined) {
      data.validityDays = Math.max(1, Math.round(Number(body.validityDays) || 90));
    }
    if (body.totalSittings !== undefined) {
      data.totalSittings = Math.max(1, Math.round(Number(body.totalSittings) || 1));
    }
    if (typeof body.channel === 'string') {
      const ch = body.channel.toUpperCase() as PackageChannel;
      if (ALLOWED_CHANNELS.includes(ch)) data.channel = ch;
    }
    if (typeof body.affiliateCommissionType === 'string') {
      const ct = body.affiliateCommissionType.toUpperCase() as CommissionType;
      if (ALLOWED_COMMISSION_TYPES.includes(ct)) data.affiliateCommissionType = ct;
    }
    if (body.affiliateCommissionValue !== undefined) {
      data.affiliateCommissionValue = Math.max(0, Number(body.affiliateCommissionValue) || 0);
    }
    if (body.badgeText !== undefined) {
      data.badgeText = typeof body.badgeText === 'string' ? body.badgeText.trim() || null : null;
    }
    if (typeof body.isFeatured === 'boolean') data.isFeatured = body.isFeatured;
    if (typeof body.isActive === 'boolean') data.isActive = body.isActive;

    const serviceIds = Array.isArray(body.serviceIds)
      ? Array.from(new Set(body.serviceIds.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)))
      : null;

    const pkg = await prisma.$transaction(async (tx) => {
      if (serviceIds !== null) {
        await tx.packageItem.deleteMany({ where: { packageId: id } });
        if (serviceIds.length > 0) {
          await tx.packageItem.createMany({
            data: serviceIds.map((serviceId) => ({ packageId: id, serviceId, quantity: 1 })),
          });
        }
      }

      return tx.package.update({
        where: { id },
        data,
        include: {
          items: { include: { service: true } },
          _count: { select: { appointments: true, customerPackages: true } },
        },
      });
    });

    return NextResponse.json({ pkg });
  } catch (error) {
    console.error('PATCH /api/admin/packages failed:', error);
    return NextResponse.json({ error: 'Unable to update package.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const id = req.nextUrl.searchParams.get('id')?.trim() || '';
    if (!id) {
      return NextResponse.json({ error: 'Package ID required.' }, { status: 400 });
    }

    const pkg = await prisma.package.findUnique({
      where: { id },
      include: { _count: { select: { appointments: true, customerPackages: true } } },
    });
    if (!pkg) {
      return NextResponse.json({ error: 'Package not found.' }, { status: 404 });
    }

    if (pkg._count.appointments > 0 || pkg._count.customerPackages > 0) {
      await prisma.package.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        deleted: false,
        archived: true,
        message: 'Package is linked to existing bookings/clients, so it was deactivated instead of deleted.',
      });
    }

    await prisma.package.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/admin/packages failed:', error);
    return NextResponse.json({ error: 'Unable to delete package.' }, { status: 500 });
  }
}
