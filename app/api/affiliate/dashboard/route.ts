import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!['AFFILIATE', 'MANAGER', 'SUPER_ADMIN'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    let partner = await prisma.affiliatePartner.findUnique({
      where: { userId: session.sub },
      include: { user: { select: { name: true, email: true, phone: true } } },
    });

    if (!partner && (session.role === 'SUPER_ADMIN' || session.role === 'MANAGER')) {
      partner = await prisma.affiliatePartner.findFirst({
        include: { user: { select: { name: true, email: true, phone: true } } },
        orderBy: { totalEarningsInr: 'desc' },
      });
    }

    const packages = await prisma.package.findMany({
      where: {
        isActive: true,
        channel: { in: ['AFFILIATE', 'BOTH'] },
      },
      include: { items: { include: { service: true } } },
      orderBy: { packagePriceInr: 'asc' },
    });

    const referrals = partner
      ? await prisma.invoice.findMany({
          where: { affiliateCode: partner.referralCode },
          orderBy: { createdAt: 'desc' },
          take: 20,
        })
      : [];

    const appointments = partner
      ? await prisma.appointment.findMany({
          where: { affiliateCode: partner.referralCode },
          include: {
            customer: { select: { name: true } },
            package: { select: { name: true } },
            service: { select: { name: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        })
      : [];

    return NextResponse.json({
      partner,
      packages,
      referrals,
      appointments,
    });
  } catch (error) {
    console.error('GET /api/affiliate/dashboard failed:', error);
    return NextResponse.json({ error: 'Unable to load affiliate dashboard.' }, { status: 500 });
  }
}
