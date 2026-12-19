import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, STAFF_ROLES, verifyMutationOrigin } from '@/lib/auth';
import type { AppointmentStatus } from '@prisma/client';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!STAFF_ROLES.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const stylistFilter = req.nextUrl.searchParams.get('stylistId')?.trim();

    const [appointments, stylists, services] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          ...(stylistFilter && stylistFilter !== 'all' ? { stylistId: stylistFilter } : {}),
        },
        include: {
          customer: { select: { id: true, name: true, phone: true } },
          stylist: { select: { id: true, name: true, specialty: true } },
          service: { select: { id: true, name: true, priceInr: true, durationMinutes: true } },
          package: { select: { id: true, name: true, packagePriceInr: true } },
        },
        orderBy: { scheduledAt: 'asc' },
      }),
      prisma.user.findMany({
        where: { role: 'STYLIST', isActive: true },
        select: { id: true, name: true, specialty: true },
      }),
      prisma.service.findMany({
        where: { isActive: true },
        select: { id: true, name: true, priceInr: true, durationMinutes: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return NextResponse.json({ appointments, stylists, services });
  } catch (error) {
    console.error('GET /api/admin/calendar failed:', error);
    return NextResponse.json({ error: 'Unable to load appointments.' }, { status: 500 });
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
      customerName?: unknown;
      customerPhone?: unknown;
      serviceId?: unknown;
      stylistId?: unknown;
      scheduledAt?: unknown;
      notes?: unknown;
    };

    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.replace(/\D/g, '').slice(-10) : '';
    const serviceId = typeof body.serviceId === 'string' ? body.serviceId.trim() : '';
    const stylistId = typeof body.stylistId === 'string' && body.stylistId.trim() ? body.stylistId.trim() : null;
    const scheduledAt = new Date(typeof body.scheduledAt === 'string' ? body.scheduledAt : '');
    const notes = typeof body.notes === 'string' ? body.notes.trim() : null;

    if (!customerName || customerPhone.length !== 10 || !serviceId || Number.isNaN(scheduledAt.getTime())) {
      return NextResponse.json(
        { error: 'Customer name, 10-digit phone, service, and date/time are required.' },
        { status: 400 }
      );
    }

    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service) {
      return NextResponse.json({ error: 'Service not found.' }, { status: 404 });
    }

    const customer = await prisma.user.upsert({
      where: { phone: customerPhone },
      update: { name: customerName },
      create: { name: customerName, phone: customerPhone, role: 'CUSTOMER' },
    });

    const bookingCode = `TQ-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;

    const appointment = await prisma.appointment.create({
      data: {
        bookingCode,
        customerId: customer.id,
        stylistId,
        serviceId: service.id,
        scheduledAt,
        durationMinutes: service.durationMinutes,
        status: 'CONFIRMED',
        source: 'FRONT_DESK',
        totalInr: service.priceInr,
        notes,
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        stylist: { select: { id: true, name: true, specialty: true } },
        service: { select: { id: true, name: true, priceInr: true, durationMinutes: true } },
        package: { select: { id: true, name: true, packagePriceInr: true } },
      },
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/calendar failed:', error);
    return NextResponse.json({ error: 'Unable to create appointment.' }, { status: 500 });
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
      stylistId?: unknown;
    };

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    const status = typeof body.status === 'string' ? (body.status as AppointmentStatus) : undefined;
    const stylistId =
      typeof body.stylistId === 'string' ? body.stylistId.trim() || null : undefined;

    if (!id) {
      return NextResponse.json({ error: 'Appointment ID is required.' }, { status: 400 });
    }

    const appointment = await prisma.appointment.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(stylistId !== undefined ? { stylistId } : {}),
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        stylist: { select: { id: true, name: true, specialty: true } },
        service: { select: { id: true, name: true, priceInr: true, durationMinutes: true } },
        package: { select: { id: true, name: true, packagePriceInr: true } },
      },
    });

    return NextResponse.json({ appointment });
  } catch (error) {
    console.error('PATCH /api/admin/calendar failed:', error);
    return NextResponse.json({ error: 'Unable to update appointment.' }, { status: 500 });
  }
}
