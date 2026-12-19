import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';
import type { CommissionType } from '@prisma/client';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const [coupons, affiliates] = await Promise.all([
      prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.affiliatePartner.findMany({
        include: {
          user: { select: { id: true, name: true, phone: true, email: true } },
        },
        orderBy: { totalEarningsInr: 'desc' },
      }),
    ]);

    return NextResponse.json({ coupons, affiliates });
  } catch (error) {
    console.error('GET /api/admin/offers failed:', error);
    return NextResponse.json({ error: 'Unable to load offers and affiliates.' }, { status: 500 });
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
      code?: unknown;
      title?: unknown;
      discountType?: unknown;
      discountValue?: unknown;
      minBillInr?: unknown;
      maxDiscountInr?: unknown;
    };

    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const discountType = (typeof body.discountType === 'string' ? body.discountType.toUpperCase() : 'PERCENTAGE') as CommissionType;
    const discountValue = Math.max(1, Number(body.discountValue) || 10);
    const minBillInr = Math.max(0, Math.round(Number(body.minBillInr) || 0));
    const maxDiscountInr = body.maxDiscountInr ? Math.round(Number(body.maxDiscountInr)) : null;

    if (!code || !title) {
      return NextResponse.json({ error: 'Coupon code and title are required.' }, { status: 400 });
    }

    const coupon = await prisma.coupon.create({
      data: {
        code,
        title,
        discountType,
        discountValue,
        minBillInr,
        maxDiscountInr,
      },
    });

    return NextResponse.json({ coupon }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/offers failed:', error);
    return NextResponse.json({ error: 'Unable to create coupon.' }, { status: 500 });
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
      type?: unknown;
      id?: unknown;
      isActive?: unknown;
      isApproved?: unknown;
      settlePayout?: unknown;
    };

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    const type = typeof body.type === 'string' ? body.type : 'coupon';
    if (!id) return NextResponse.json({ error: 'ID is required.' }, { status: 400 });

    if (type === 'affiliate') {
      const affiliate = await prisma.affiliatePartner.update({
        where: { id },
        data: {
          ...(typeof body.isApproved === 'boolean' ? { isApproved: body.isApproved } : {}),
          ...(body.settlePayout === true ? { pendingPayoutInr: 0 } : {}),
        },
      });
      return NextResponse.json({ affiliate });
    }

    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
      },
    });

    return NextResponse.json({ coupon });
  } catch (error) {
    console.error('PATCH /api/admin/offers failed:', error);
    return NextResponse.json({ error: 'Unable to update offer or affiliate.' }, { status: 500 });
  }
}
