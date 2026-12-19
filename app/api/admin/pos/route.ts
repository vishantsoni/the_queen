import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';
import type { PaymentMethod } from '@prisma/client';

const ALLOWED_PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'UPI', 'CARD', 'SPLIT'];

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const [services, packages, stylists, coupons, affiliates, settings, recentInvoices] =
      await Promise.all([
        prisma.service.findMany({
          where: { isActive: true },
          include: { category: true },
          orderBy: { name: 'asc' },
        }),
        prisma.package.findMany({
          where: { isActive: true },
          orderBy: { packagePriceInr: 'asc' },
        }),
        prisma.user.findMany({
          where: { role: 'STYLIST', isActive: true },
          select: { id: true, name: true, specialty: true },
        }),
        prisma.coupon.findMany({
          where: { isActive: true },
          orderBy: { code: 'asc' },
        }),
        prisma.affiliatePartner.findMany({
          where: { isApproved: true },
          include: {
            user: { select: { id: true, name: true, phone: true } },
          },
          orderBy: { referralCode: 'asc' },
        }),
        prisma.siteSetting.findUnique({ where: { id: 'default' } }),
        prisma.invoice.findMany({
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { items: true },
        }),
      ]);

    return NextResponse.json({
      services,
      packages,
      stylists,
      coupons,
      affiliates,
      settings,
      recentInvoices,
    });
  } catch (error) {
    console.error('GET /api/admin/pos failed:', error);
    return NextResponse.json({ error: 'Unable to load POS catalog.' }, { status: 500 });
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
      customerName?: unknown;
      customerPhone?: unknown;
      customerEmail?: unknown;
      stylistId?: unknown;
      paymentMethod?: unknown;
      couponCode?: unknown;
      affiliateCode?: unknown;
      manualDiscountInr?: unknown;
      items?: Array<{
        description: string;
        quantity: number;
        unitPriceInr: number;
        stylistId?: string | null;
      }>;
    };

    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const rawPhone = typeof body.customerPhone === 'string' ? body.customerPhone.replace(/\D/g, '') : '';
    const customerPhone = rawPhone ? rawPhone.slice(-10) : null;
    const customerEmail =
      typeof body.customerEmail === 'string' && body.customerEmail.trim()
        ? body.customerEmail.trim().toLowerCase()
        : null;
    const stylistId = typeof body.stylistId === 'string' && body.stylistId.trim() ? body.stylistId.trim() : null;
    const rawPay = (typeof body.paymentMethod === 'string' ? body.paymentMethod.toUpperCase() : 'UPI') as PaymentMethod;
    const paymentMethod = ALLOWED_PAYMENT_METHODS.includes(rawPay) ? rawPay : 'UPI';
    const couponCode = typeof body.couponCode === 'string' && body.couponCode.trim() ? body.couponCode.trim().toUpperCase() : null;
    const affiliateCode = typeof body.affiliateCode === 'string' && body.affiliateCode.trim() ? body.affiliateCode.trim().toUpperCase() : null;
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || rawItems.length === 0) {
      return NextResponse.json(
        { error: 'Customer name and at least one bill item are required.' },
        { status: 400 }
      );
    }

    if (customerPhone && customerPhone.length !== 10) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit client phone number (or leave it blank).' },
        { status: 400 }
      );
    }

    const sanitizedItems = rawItems.map((item) => {
      const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
      const price = Math.max(0, Math.round(Number(item.unitPriceInr) || 0));
      return {
        description: String(item.description || 'Salon Service').trim(),
        quantity: qty,
        unitPriceInr: price,
        totalInr: qty * price,
        stylistId: item.stylistId || stylistId,
      };
    });

    const subtotalInr = sanitizedItems.reduce((sum, i) => sum + i.totalInr, 0);
    let discountInr = Math.max(0, Math.round(Number(body.manualDiscountInr) || 0));
    let validCouponId: string | null = null;
    let appliedCouponCode: string | null = null;

    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({ where: { code: couponCode } });
      if (coupon && coupon.isActive && subtotalInr >= coupon.minBillInr) {
        const d =
          coupon.discountType === 'PERCENTAGE'
            ? Math.round((subtotalInr * coupon.discountValue) / 100)
            : Math.round(coupon.discountValue);
        const capped = coupon.maxDiscountInr ? Math.min(d, coupon.maxDiscountInr) : d;
        discountInr += capped;
        validCouponId = coupon.id;
        appliedCouponCode = coupon.code;
      }
    }

    discountInr = Math.min(subtotalInr, discountInr);
    const taxableAmount = Math.max(0, subtotalInr - discountInr);

    const settings = await prisma.siteSetting.findUnique({ where: { id: 'default' } });
    const gstApplied = Boolean(settings?.isGstEnabled);
    const gstPercent = settings?.gstPercent ?? 18;
    const gstAmountInr = gstApplied ? Math.round((taxableAmount * gstPercent) / 100) : 0;
    const totalInr = taxableAmount + gstAmountInr;

    const invoiceNumber = `TQ-INV-${crypto.randomInt(1001, 99999)}`;

    const result = await prisma.$transaction(async (tx) => {
      let customerId: string | null = null;
      let customerAutoCreated = false;

      if (customerPhone && customerPhone.length === 10) {
        const existing = await tx.user.findUnique({ where: { phone: customerPhone } });
        if (existing) {
          customerId = existing.id;
          if (existing.role === 'CUSTOMER') {
            await tx.user.update({
              where: { id: existing.id },
              data: {
                name: customerName || existing.name,
                ...(customerEmail && !existing.email ? { email: customerEmail } : {}),
              },
            });
          }
        } else {
          const created = await tx.user.create({
            data: {
              name: customerName,
              phone: customerPhone,
              email: customerEmail,
              role: 'CUSTOMER',
            },
          });
          customerId = created.id;
          customerAutoCreated = true;
        }
      }

      if (validCouponId) {
        await tx.coupon.update({
          where: { id: validCouponId },
          data: { usageCount: { increment: 1 } },
        });
      }

      let affiliateCommissionInr = 0;
      let appliedAffiliateCode: string | null = null;

      if (affiliateCode) {
        const partner = await tx.affiliatePartner.findUnique({
          where: { referralCode: affiliateCode },
        });
        if (partner && partner.isApproved) {
          appliedAffiliateCode = partner.referralCode;
          affiliateCommissionInr = Math.round((taxableAmount * partner.commissionRate) / 100);
          await tx.affiliatePartner.update({
            where: { id: partner.id },
            data: {
              totalEarningsInr: { increment: affiliateCommissionInr },
              pendingPayoutInr: { increment: affiliateCommissionInr },
            },
          });
        }
      }

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          customerId,
          customerName,
          customerPhone,
          stylistId,
          subtotalInr,
          discountInr,
          gstApplied,
          gstAmountInr,
          totalInr,
          paymentMethod,
          couponCode: appliedCouponCode,
          affiliateCode: appliedAffiliateCode || affiliateCode,
          items: {
            create: sanitizedItems,
          },
        },
        include: {
          items: true,
          stylist: { select: { id: true, name: true } },
        },
      });

      return { invoice, customerAutoCreated, affiliateCommissionInr };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/pos failed:', error);
    return NextResponse.json({ error: 'Unable to generate bill.' }, { status: 500 });
  }
}
