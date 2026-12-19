import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const id = req.nextUrl.searchParams.get('id')?.trim();
    const number = req.nextUrl.searchParams.get('number')?.trim();

    const [settings, invoices, selected] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: 'default' } }),
      prisma.invoice.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: { items: true, stylist: { select: { name: true } } },
      }),
      id
        ? prisma.invoice.findUnique({
            where: { id },
            include: { items: true, stylist: { select: { name: true } } },
          })
        : number
          ? prisma.invoice.findUnique({
              where: { invoiceNumber: number },
              include: { items: true, stylist: { select: { name: true } } },
            })
          : null,
    ]);

    return NextResponse.json({
      settings,
      invoices,
      invoice: selected || invoices[0] || null,
    });
  } catch (error) {
    console.error('GET /api/admin/invoices failed:', error);
    return NextResponse.json({ error: 'Unable to load invoice.' }, { status: 500 });
  }
}
