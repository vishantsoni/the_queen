import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, STAFF_ROLES, verifyMutationOrigin } from '@/lib/auth';
import type { QueueStatus } from '@prisma/client';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!STAFF_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const [entries, stylists, services] = await Promise.all([
      prisma.walkInQueue.findMany({
        include: {
          assignedStylist: { select: { id: true, name: true, specialty: true } },
          service: { select: { id: true, name: true, durationMinutes: true, priceInr: true } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.user.findMany({
        where: { role: 'STYLIST', isActive: true },
        select: { id: true, name: true, specialty: true },
      }),
      prisma.service.findMany({
        where: { isActive: true },
        select: { id: true, name: true, durationMinutes: true, priceInr: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return NextResponse.json({ entries, stylists, services });
  } catch (error) {
    console.error('GET /api/admin/queue failed:', error);
    return NextResponse.json({ error: 'Unable to load walk-in queue.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!STAFF_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      guestName?: unknown;
      guestPhone?: unknown;
      serviceId?: unknown;
      serviceName?: unknown;
      assignedStylistId?: unknown;
      estimatedWaitMin?: unknown;
      notes?: unknown;
    };

    const guestName = typeof body.guestName === 'string' ? body.guestName.trim() : '';
    const guestPhone = typeof body.guestPhone === 'string' ? body.guestPhone.replace(/\D/g, '').slice(-10) : '';
    const serviceId = typeof body.serviceId === 'string' && body.serviceId.trim() ? body.serviceId.trim() : null;
    let serviceName = typeof body.serviceName === 'string' ? body.serviceName.trim() : '';
    const assignedStylistId =
      typeof body.assignedStylistId === 'string' && body.assignedStylistId.trim()
        ? body.assignedStylistId.trim()
        : null;
    const estimatedWaitMin = Math.max(0, Number(body.estimatedWaitMin) || 15);
    const notes = typeof body.notes === 'string' ? body.notes.trim() : null;

    if (serviceId && !serviceName) {
      const svc = await prisma.service.findUnique({ where: { id: serviceId } });
      if (svc) serviceName = svc.name;
    }

    if (!guestName || guestPhone.length !== 10 || !serviceName) {
      return NextResponse.json(
        { error: 'Guest name, 10-digit mobile, and service are required.' },
        { status: 400 }
      );
    }

    const totalToday = await prisma.walkInQueue.count();
    const tokenNumber = `Q-${101 + totalToday}`;

    const entry = await prisma.walkInQueue.create({
      data: {
        tokenNumber,
        guestName,
        guestPhone,
        serviceName,
        serviceId,
        assignedStylistId,
        estimatedWaitMin,
        notes,
        status: 'WAITING',
      },
      include: {
        assignedStylist: { select: { id: true, name: true, specialty: true } },
        service: { select: { id: true, name: true, durationMinutes: true, priceInr: true } },
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/queue failed:', error);
    return NextResponse.json({ error: 'Unable to add walk-in guest.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!STAFF_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      id?: unknown;
      status?: unknown;
      assignedStylistId?: unknown;
    };

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    const status = typeof body.status === 'string' ? (body.status as QueueStatus) : undefined;
    const assignedStylistId =
      typeof body.assignedStylistId === 'string' ? body.assignedStylistId.trim() || null : undefined;

    if (!id) {
      return NextResponse.json({ error: 'Queue entry ID is required.' }, { status: 400 });
    }

    const entry = await prisma.walkInQueue.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(assignedStylistId !== undefined ? { assignedStylistId } : {}),
        ...(status === 'IN_CHAIR' ? { estimatedWaitMin: 0 } : {}),
      },
      include: {
        assignedStylist: { select: { id: true, name: true, specialty: true } },
        service: { select: { id: true, name: true, durationMinutes: true, priceInr: true } },
      },
    });

    return NextResponse.json({ entry });
  } catch (error) {
    console.error('PATCH /api/admin/queue failed:', error);
    return NextResponse.json({ error: 'Unable to update queue entry.' }, { status: 500 });
  }
}
