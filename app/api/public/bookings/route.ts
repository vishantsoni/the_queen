import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';
import {
  DEFAULT_PACKAGES,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STYLISTS,
} from '@/lib/default-catalog';

const FALLBACK_COUPONS: Record<
  string,
  { discountType: 'PERCENTAGE' | 'FLAT'; discountValue: number; minBillInr: number; maxDiscountInr: number }
> = {
  QUEEN10: { discountType: 'PERCENTAGE', discountValue: 10, minBillInr: 1500, maxDiscountInr: 2500 },
  BRIDAL2500: { discountType: 'FLAT', discountValue: 2500, minBillInr: 15000, maxDiscountInr: 2500 },
};

export async function GET() {
  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({
      services: DEFAULT_SERVICES,
      packages: DEFAULT_PACKAGES,
      stylists: DEFAULT_STYLISTS,
      settings: DEFAULT_SITE_SETTINGS,
    });
  }

  try {
    const [services, packages, stylists, settings] = await Promise.all([
      prisma.service.findMany({
        where: { isActive: true },
        include: { category: true },
        orderBy: [{ category: { sortOrder: 'asc' } }, { priceInr: 'asc' }],
      }),
      prisma.package.findMany({
        where: { isActive: true, channel: { in: ['WEBSITE', 'BOTH'] } },
        orderBy: { packagePriceInr: 'asc' },
      }),
      prisma.user.findMany({
        where: { role: 'STYLIST', isActive: true },
        select: { id: true, name: true, specialty: true },
      }),
      prisma.siteSetting.findUnique({ where: { id: 'default' } }),
    ]);

    return NextResponse.json({ services, packages, stylists, settings });
  } catch (error) {
    console.error('GET /api/public/bookings failed:', error);
    return NextResponse.json({
      services: DEFAULT_SERVICES,
      packages: DEFAULT_PACKAGES,
      stylists: DEFAULT_STYLISTS,
      settings: DEFAULT_SITE_SETTINGS,
    });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  try {
    const session = await getSessionFromRequest(req);
    const body = (await req.json()) as {
      serviceId?: unknown;
      serviceIds?: unknown;
      packageId?: unknown;
      stylistId?: unknown;
      scheduledAt?: unknown;
      customerName?: unknown;
      customerPhone?: unknown;
      customerEmail?: unknown;
      couponCode?: unknown;
      affiliateCode?: unknown;
      notes?: unknown;
    };

    const rawServiceIds = Array.isArray(body.serviceIds)
      ? body.serviceIds.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim())
      : [];
    const singleServiceId = typeof body.serviceId === 'string' && body.serviceId.trim() ? body.serviceId.trim() : null;
    const requestedServiceIds = rawServiceIds.length > 0 ? rawServiceIds : singleServiceId ? [singleServiceId] : [];
    const packageId = typeof body.packageId === 'string' && body.packageId.trim() ? body.packageId.trim() : null;
    const stylistId = typeof body.stylistId === 'string' && body.stylistId.trim() ? body.stylistId.trim() : null;
    const scheduledAtStr = typeof body.scheduledAt === 'string' ? body.scheduledAt : '';
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : session?.name || '';
    const rawPhone = typeof body.customerPhone === 'string' ? body.customerPhone : session?.phone || '';
    const customerPhone = rawPhone.replace(/\D/g, '').slice(-10);
    const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim() : session?.email || null;
    const couponCode = typeof body.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : null;
    const affiliateCode = typeof body.affiliateCode === 'string' ? body.affiliateCode.trim().toUpperCase() : null;
    const notes = typeof body.notes === 'string' ? body.notes.trim() : null;

    if ((requestedServiceIds.length === 0 && !packageId) || !scheduledAtStr || !customerName || customerPhone.length !== 10) {
      return NextResponse.json(
        { error: 'Please select a service or package, date/time, name, and 10-digit mobile.' },
        { status: 400 }
      );
    }

    const scheduledAt = new Date(scheduledAtStr);
    if (Number.isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ error: 'Invalid appointment date or time.' }, { status: 400 });
    }

    const bookingCode = `TQ-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;

    if (!process.env.DATABASE_URL?.trim()) {
      let totalInr = 0;
      let durationMinutes = 0;
      const matchedServices = DEFAULT_SERVICES.filter((s) => requestedServiceIds.includes(s.id));
      for (const s of matchedServices) {
        totalInr += s.priceInr;
        durationMinutes += s.durationMinutes;
      }
      const matchedPkg = packageId ? DEFAULT_PACKAGES.find((p) => p.id === packageId) || null : null;
      if (matchedPkg) {
        totalInr += matchedPkg.packagePriceInr;
        durationMinutes = Math.max(durationMinutes, 90);
      }
      if (totalInr === 0 && requestedServiceIds.length > 0) {
        totalInr = DEFAULT_SERVICES[0].priceInr;
        durationMinutes = DEFAULT_SERVICES[0].durationMinutes;
      }
      if (couponCode && FALLBACK_COUPONS[couponCode]) {
        const c = FALLBACK_COUPONS[couponCode];
        if (totalInr >= c.minBillInr) {
          const disc =
            c.discountType === 'PERCENTAGE'
              ? Math.round((totalInr * c.discountValue) / 100)
              : c.discountValue;
          totalInr = Math.max(0, totalInr - Math.min(disc, c.maxDiscountInr));
        }
      }
      const matchedStylist = stylistId ? DEFAULT_STYLISTS.find((st) => st.id === stylistId) || null : null;
      return NextResponse.json(
        {
          appointment: {
            id: `preview-${bookingCode}`,
            bookingCode,
            scheduledAt: scheduledAt.toISOString(),
            durationMinutes: durationMinutes || 60,
            totalInr,
            status: 'CONFIRMED',
            service: matchedServices[0] || null,
            package: matchedPkg,
            stylist: matchedStylist,
          },
          previewMode: true,
        },
        { status: 201 }
      );
    }

    let totalInr = 0;
    let durationMinutes = 0;

    let resolvedServiceId: string | null = null;
    let resolvedPackageId: string | null = null;
    const extraServiceNames: string[] = [];

    if (requestedServiceIds.length > 0) {
      const svcs = await prisma.service.findMany({
        where: {
          OR: requestedServiceIds.flatMap((id) => [{ id }, { slug: id }]),
        },
      });
      if (svcs.length === 0) {
        return NextResponse.json({ error: 'Selected service not found.' }, { status: 404 });
      }
      resolvedServiceId = svcs[0].id;
      for (const s of svcs) {
        totalInr += s.priceInr;
        durationMinutes += s.durationMinutes;
      }
      if (svcs.length > 1) {
        extraServiceNames.push(...svcs.slice(1).map((s) => s.name));
      }
    }

    if (packageId) {
      const pkg = await prisma.package.findFirst({
        where: { OR: [{ id: packageId }, { slug: packageId }] },
      });
      if (!pkg) return NextResponse.json({ error: 'Selected package not found.' }, { status: 404 });
      resolvedPackageId = pkg.id;
      totalInr += pkg.packagePriceInr;
      durationMinutes = Math.max(durationMinutes, 90);
    }

    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({ where: { code: couponCode } });
      if (coupon && coupon.isActive && totalInr >= coupon.minBillInr) {
        const discount =
          coupon.discountType === 'PERCENTAGE'
            ? Math.round((totalInr * coupon.discountValue) / 100)
            : Math.round(coupon.discountValue);
        const capped = coupon.maxDiscountInr ? Math.min(discount, coupon.maxDiscountInr) : discount;
        totalInr = Math.max(0, totalInr - capped);
      }
    }

    let customer = session?.sub
      ? await prisma.user.findUnique({ where: { id: session.sub } })
      : null;

    if (!customer) {
      customer = await prisma.user.upsert({
        where: { phone: customerPhone },
        update: { name: customerName, ...(customerEmail ? { email: customerEmail } : {}) },
        create: {
          name: customerName,
          phone: customerPhone,
          email: customerEmail,
          role: 'CUSTOMER',
        },
      });
    }

    const combinedNotes = [
      extraServiceNames.length > 0 ? `Additional rituals: ${extraServiceNames.join(', ')}` : '',
      notes || '',
    ]
      .filter(Boolean)
      .join(' · ') || null;

    const appointment = await prisma.appointment.create({
      data: {
        bookingCode,
        customerId: customer.id,
        stylistId,
        serviceId: resolvedServiceId,
        packageId: resolvedPackageId,
        scheduledAt,
        durationMinutes: durationMinutes || 60,
        status: 'CONFIRMED',
        source: affiliateCode ? 'AFFILIATE' : 'WEBSITE',
        totalInr,
        affiliateCode,
        notes: combinedNotes,
      },
      include: {
        service: true,
        package: true,
        stylist: { select: { id: true, name: true, specialty: true } },
      },
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    console.error('POST /api/public/bookings failed:', error);
    return NextResponse.json({ error: 'Unable to create booking.' }, { status: 500 });
  }
}
