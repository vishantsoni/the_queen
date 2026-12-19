import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [user, appointments, customerPackages, invoices, reviews] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.sub },
        select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
      }),
      prisma.appointment.findMany({
        where: { customerId: session.sub },
        include: {
          service: true,
          package: true,
          stylist: { select: { id: true, name: true, specialty: true } },
        },
        orderBy: { scheduledAt: 'desc' },
      }),
      prisma.customerPackage.findMany({
        where: { customerId: session.sub },
        include: { package: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.invoice.findMany({
        where: {
          OR: [
            { customerId: session.sub },
            { customerPhone: session.phone },
          ],
        },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.review.findMany({
        where: { customerId: session.sub },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return NextResponse.json({
      user,
      appointments,
      customerPackages,
      invoices,
      reviews,
    });
  } catch (error) {
    console.error('GET /api/profile failed:', error);
    return NextResponse.json({ error: 'Unable to load customer dashboard.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { appointmentId?: unknown; action?: unknown };
    const appointmentId = typeof body.appointmentId === 'string' ? body.appointmentId : '';
    const action = typeof body.action === 'string' ? body.action : '';

    if (!appointmentId || action !== 'cancel') {
      return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
    }

    const updated = await prisma.appointment.updateMany({
      where: {
        id: appointmentId,
        customerId: session.sub,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
      data: { status: 'CANCELLED' },
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: 'Appointment cannot be cancelled.' }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('PATCH /api/profile failed:', error);
    return NextResponse.json({ error: 'Unable to update appointment.' }, { status: 500 });
  }
}
