import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';
import { slugify } from '@/lib/format';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const [settings, categories, services, reviews] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: 'default' } }),
      prisma.serviceCategory.findMany({ orderBy: { sortOrder: 'asc' } }),
      prisma.service.findMany({
        include: { category: true },
        orderBy: [{ category: { sortOrder: 'asc' } }, { priceInr: 'asc' }],
      }),
      prisma.review.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);

    return NextResponse.json({ settings, categories, services, reviews });
  } catch (error) {
    console.error('GET /api/admin/cms failed:', error);
    return NextResponse.json({ error: 'Unable to load CMS data.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      action?: unknown;
      settings?: Record<string, unknown>;
      serviceId?: unknown;
      priceInr?: unknown;
      isActive?: unknown;
      reviewId?: unknown;
      isApproved?: unknown;
      isFeatured?: unknown;
    };

    if (body.action === 'updateService' && typeof body.serviceId === 'string') {
      const sBody = body as Record<string, unknown>;
      const service = await prisma.service.update({
        where: { id: body.serviceId },
        data: {
          ...(typeof sBody.name === 'string' && sBody.name.trim() ? { name: sBody.name.trim() } : {}),
          ...(typeof sBody.categoryId === 'string' && sBody.categoryId.trim() ? { categoryId: sBody.categoryId.trim() } : {}),
          ...(sBody.description !== undefined
            ? { description: typeof sBody.description === 'string' ? sBody.description.trim() || null : null }
            : {}),
          ...(typeof sBody.durationMinutes === 'number'
            ? { durationMinutes: Math.max(10, Math.round(sBody.durationMinutes)) }
            : {}),
          ...(typeof body.priceInr === 'number' ? { priceInr: Math.max(0, Math.round(body.priceInr)) } : {}),
          ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
          ...(typeof sBody.isFeatured === 'boolean' ? { isFeatured: sBody.isFeatured } : {}),
        },
        include: { category: true },
      });
      return NextResponse.json({ service });
    }

    if (body.action === 'updateReview' && typeof body.reviewId === 'string') {
      const review = await prisma.review.update({
        where: { id: body.reviewId },
        data: {
          ...(typeof body.isApproved === 'boolean' ? { isApproved: body.isApproved } : {}),
          ...(typeof body.isFeatured === 'boolean' ? { isFeatured: body.isFeatured } : {}),
        },
      });
      return NextResponse.json({ review });
    }

    const s: Record<string, unknown> =
      body.settings && typeof body.settings === 'object'
        ? body.settings
        : (body as Record<string, unknown>);
    const settings = await prisma.siteSetting.upsert({
      where: { id: 'default' },
      update: {
        ...(typeof s.studioName === 'string' ? { studioName: s.studioName } : {}),
        ...(typeof s.tagline === 'string' ? { tagline: s.tagline } : {}),
        ...(typeof s.heroTitle === 'string' ? { heroTitle: s.heroTitle } : {}),
        ...(typeof s.heroSubtitle === 'string' ? { heroSubtitle: s.heroSubtitle } : {}),
        ...(typeof s.phone === 'string' ? { phone: s.phone } : {}),
        ...(typeof s.email === 'string' ? { email: s.email } : {}),
        ...(typeof s.address === 'string' ? { address: s.address } : {}),
        ...(typeof s.hours === 'string' ? { hours: s.hours } : {}),
        ...(typeof s.whatsappNumber === 'string' ? { whatsappNumber: s.whatsappNumber } : {}),
        ...(typeof s.isGstEnabled === 'boolean' ? { isGstEnabled: s.isGstEnabled } : {}),
        ...(typeof s.gstNumber === 'string' ? { gstNumber: s.gstNumber || null } : {}),
        ...(typeof s.gstPercent === 'number' ? { gstPercent: s.gstPercent } : {}),
        ...(typeof s.announcementText === 'string' ? { announcementText: s.announcementText } : {}),
      },
      create: {
        id: 'default',
        isGstEnabled: typeof s.isGstEnabled === 'boolean' ? s.isGstEnabled : false,
      },
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error('PATCH /api/admin/cms failed:', error);
    return NextResponse.json({ error: 'Unable to update website CMS settings.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      categoryId?: unknown;
      name?: unknown;
      description?: unknown;
      durationMinutes?: unknown;
      priceInr?: unknown;
      isFeatured?: unknown;
    };

    const categoryId = typeof body.categoryId === 'string' ? body.categoryId : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : null;
    const durationMinutes = Math.max(15, Math.round(Number(body.durationMinutes) || 60));
    const priceInr = Math.max(0, Math.round(Number(body.priceInr) || 0));

    if (!categoryId || !name || priceInr <= 0) {
      return NextResponse.json(
        { error: 'Category, service name, and price are required.' },
        { status: 400 }
      );
    }

    const service = await prisma.service.create({
      data: {
        categoryId,
        name,
        slug: `${slugify(name)}-${Date.now().toString(36).slice(-4)}`,
        description,
        durationMinutes,
        priceInr,
        isFeatured: Boolean(body.isFeatured),
      },
      include: { category: true },
    });

    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/cms failed:', error);
    return NextResponse.json({ error: 'Unable to create service.' }, { status: 500 });
  }
}
