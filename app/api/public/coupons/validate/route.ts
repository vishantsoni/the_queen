import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

const DEFAULT_COUPONS = [
  {
    code: 'QUEEN10',
    title: 'Welcome Privilege — 10% Off',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minBillInr: 1500,
    maxDiscountInr: 2500,
    isActive: true,
    expiresAt: null as Date | null,
  },
  {
    code: 'BRIDAL2500',
    title: 'Bridal Couture Privilege — ₹2,500 Off',
    discountType: 'FLAT',
    discountValue: 2500,
    minBillInr: 15000,
    maxDiscountInr: 2500,
    isActive: true,
    expiresAt: null as Date | null,
  },
];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { code?: unknown; subtotalInr?: unknown };
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const subtotalInr = Math.max(0, Number(body.subtotalInr) || 0);

    if (!code) {
      return NextResponse.json({ error: 'Coupon code is required.' }, { status: 400 });
    }

    let coupon = null;
    if (process.env.DATABASE_URL?.trim()) {
      try {
        coupon = await prisma.coupon.findUnique({ where: { code } });
      } catch (dbErr) {
        console.warn('Coupon DB lookup fallback:', dbErr);
      }
    }
    if (!coupon) {
      coupon = DEFAULT_COUPONS.find((c) => c.code === code) || null;
    }

    if (!coupon || !coupon.isActive) {
      return NextResponse.json({ error: 'Invalid or inactive coupon code.' }, { status: 404 });
    }

    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      return NextResponse.json({ error: 'This coupon has expired.' }, { status: 400 });
    }

    if (subtotalInr < coupon.minBillInr) {
      return NextResponse.json(
        { error: `Minimum bill of ₹${coupon.minBillInr.toLocaleString('en-IN')} required.` },
        { status: 400 }
      );
    }

    const rawDiscount =
      coupon.discountType === 'PERCENTAGE'
        ? Math.round((subtotalInr * coupon.discountValue) / 100)
        : Math.round(coupon.discountValue);
    const discountInr = coupon.maxDiscountInr
      ? Math.min(rawDiscount, coupon.maxDiscountInr)
      : rawDiscount;

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      title: coupon.title,
      discountInr: Math.min(subtotalInr, discountInr),
    });
  } catch (error) {
    console.error('POST /api/public/coupons/validate failed:', error);
    return NextResponse.json({ error: 'Unable to validate coupon.' }, { status: 500 });
  }
}
