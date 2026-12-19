import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const range = req.nextUrl.searchParams.get('range') || 'month';
    const now = new Date();
    const startDate = new Date(now);
    if (range === 'today') {
      startDate.setHours(0, 0, 0, 0);
    } else if (range === 'week') {
      startDate.setDate(now.getDate() - 7);
    } else {
      startDate.setDate(now.getDate() - 30);
    }

    const [invoices, appointments, walkIns, stylists, customersCount, totalUsersCount, affiliatesCount] = await Promise.all([
      prisma.invoice.findMany({
        where: { createdAt: { gte: startDate } },
        include: { stylist: { select: { id: true, name: true } } },
      }),
      prisma.appointment.findMany({
        where: { createdAt: { gte: startDate } },
        include: { service: { include: { category: true } } },
      }),
      prisma.walkInQueue.findMany({
        where: { createdAt: { gte: startDate } },
      }),
      prisma.user.findMany({
        where: { role: 'STYLIST', isActive: true },
        select: { id: true, name: true, specialty: true, monthlyTarget: true },
      }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.user.count(),
      prisma.user.count({ where: { role: 'AFFILIATE' } }),
    ]);

    const totalRevenueInr = invoices.reduce((sum, inv) => sum + inv.totalInr, 0);
    const totalBookings = appointments.length + walkIns.length;
    const avgBillValue = invoices.length > 0 ? Math.round(totalRevenueInr / invoices.length) : 0;

    const walkInCount = walkIns.length;
    const onlineCount = appointments.length;
    const totalVisits = Math.max(1, walkInCount + onlineCount);
    const walkInPct = Math.round((walkInCount / totalVisits) * 100);
    const onlinePct = 100 - walkInPct;

    const sourceTotals: Record<string, number> = {
      WEBSITE: 0,
      AFFILIATE: 0,
      WALK_IN: 0,
    };
    for (const appt of appointments) {
      const key = appt.source || 'WEBSITE';
      sourceTotals[key] = (sourceTotals[key] || 0) + appt.totalInr;
    }
    for (const inv of invoices) {
      if (inv.affiliateCode) {
        sourceTotals.AFFILIATE += inv.totalInr;
      } else {
        sourceTotals.WEBSITE += inv.totalInr;
      }
    }

    const staffSales = stylists.map((s) => {
      const staffInvoices = invoices.filter((i) => i.stylistId === s.id);
      const rev = staffInvoices.reduce((acc, i) => acc + i.totalInr, 0);
      const count =
        staffInvoices.length +
        appointments.filter((a) => a.stylistId === s.id).length;
      const progressPct = Math.min(100, Math.round((rev / Math.max(1, s.monthlyTarget)) * 100));
      return {
        id: s.id,
        name: s.name,
        specialty: s.specialty,
        servicesDone: count,
        revenueInr: rev,
        targetInr: s.monthlyTarget,
        progressPct,
      };
    });
    staffSales.sort((a, b) => b.revenueInr - a.revenueInr);

    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    for (const appt of appointments) {
      const jsDay = new Date(appt.scheduledAt).getDay();
      const idx = jsDay === 0 ? 6 : jsDay - 1;
      dayCounts[idx] += 1;
    }
    for (const w of walkIns) {
      const jsDay = new Date(w.createdAt).getDay();
      const idx = jsDay === 0 ? 6 : jsDay - 1;
      dayCounts[idx] += 1;
    }

    return NextResponse.json({
      range,
      kpis: {
        totalRevenueInr,
        totalBookings,
        walkInCount,
        onlineCount,
        walkInPct,
        onlinePct,
        avgBillValue,
        customersCount,
        totalUsersCount,
        affiliatesCount,
        invoicesCount: invoices.length,
      },
      leadSources: [
        { label: 'Website Direct', amountInr: sourceTotals.WEBSITE },
        { label: 'Affiliate Partners', amountInr: sourceTotals.AFFILIATE },
        { label: 'Walk-in Studio', amountInr: sourceTotals.WALK_IN },
      ],
      peakDays: days.map((label, i) => ({ label, count: dayCounts[i] })),
      staffSales,
    });
  } catch (error) {
    console.error('GET /api/admin/analytics failed:', error);
    return NextResponse.json({ error: 'Unable to load analytics.' }, { status: 500 });
  }
}
