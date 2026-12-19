import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';
import { slugify } from '@/lib/format';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const [categories, services] = await Promise.all([
      prisma.serviceCategory.findMany({
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { _count: { select: { services: true } } },
      }),
      prisma.service.findMany({
        include: {
          category: { select: { id: true, name: true, slug: true } },
          _count: { select: { appointments: true, packageItems: true, queueEntries: true } },
        },
        orderBy: [{ category: { sortOrder: 'asc' } }, { priceInr: 'asc' }],
      }),
    ]);

    return NextResponse.json({ categories, services });
  } catch (error) {
    console.error('GET /api/admin/services failed:', error);
    return NextResponse.json({ error: 'Unable to load services.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      entity?: unknown;
      categoryId?: unknown;
      name?: unknown;
      description?: unknown;
      durationMinutes?: unknown;
      priceInr?: unknown;
      sortOrder?: unknown;
      isFeatured?: unknown;
      isActive?: unknown;
    };

    if (body.entity === 'category') {
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const description = typeof body.description === 'string' ? body.description.trim() || null : null;
      const sortOrder = Math.max(0, Math.round(Number(body.sortOrder) || 0));

      if (!name) {
        return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
      }

      const baseSlug = slugify(name) || `category-${Date.now().toString(36)}`;
      const exists = await prisma.serviceCategory.findUnique({ where: { slug: baseSlug } });
      const slug = exists ? `${baseSlug}-${Date.now().toString(36).slice(-3)}` : baseSlug;

      const category = await prisma.serviceCategory.create({
        data: {
          name,
          slug,
          description,
          sortOrder,
          isActive: typeof body.isActive === 'boolean' ? body.isActive : true,
        },
        include: { _count: { select: { services: true } } },
      });

      return NextResponse.json({ category }, { status: 201 });
    }

    const categoryId = typeof body.categoryId === 'string' ? body.categoryId.trim() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() || null : null;
    const durationMinutes = Math.max(10, Math.round(Number(body.durationMinutes) || 60));
    const priceInr = Math.max(0, Math.round(Number(body.priceInr) || 0));

    if (!categoryId || !name || priceInr <= 0) {
      return NextResponse.json(
        { error: 'Category, service name, and a valid price (₹) are required.' },
        { status: 400 }
      );
    }

    const categoryExists = await prisma.serviceCategory.findUnique({ where: { id: categoryId } });
    if (!categoryExists) {
      return NextResponse.json({ error: 'Selected category not found.' }, { status: 404 });
    }

    const slug = `${slugify(name) || 'service'}-${Date.now().toString(36).slice(-4)}`;
    const service = await prisma.service.create({
      data: {
        categoryId,
        name,
        slug,
        description,
        durationMinutes,
        priceInr,
        isFeatured: Boolean(body.isFeatured),
        isActive: typeof body.isActive === 'boolean' ? body.isActive : true,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        _count: { select: { appointments: true, packageItems: true, queueEntries: true } },
      },
    });

    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/services failed:', error);
    return NextResponse.json({ error: 'Unable to create record.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      entity?: unknown;
      id?: unknown;
      categoryId?: unknown;
      name?: unknown;
      description?: unknown;
      durationMinutes?: unknown;
      priceInr?: unknown;
      sortOrder?: unknown;
      isFeatured?: unknown;
      isActive?: unknown;
    };

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!id) {
      return NextResponse.json({ error: 'ID is required.' }, { status: 400 });
    }

    if (body.entity === 'category') {
      const data: {
        name?: string;
        description?: string | null;
        sortOrder?: number;
        isActive?: boolean;
      } = {};

      if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim();
      if (body.description !== undefined) {
        data.description = typeof body.description === 'string' ? body.description.trim() || null : null;
      }
      if (body.sortOrder !== undefined) {
        data.sortOrder = Math.max(0, Math.round(Number(body.sortOrder) || 0));
      }
      if (typeof body.isActive === 'boolean') data.isActive = body.isActive;

      const category = await prisma.serviceCategory.update({
        where: { id },
        data,
        include: { _count: { select: { services: true } } },
      });
      return NextResponse.json({ category });
    }

    const data: {
      categoryId?: string;
      name?: string;
      description?: string | null;
      durationMinutes?: number;
      priceInr?: number;
      isFeatured?: boolean;
      isActive?: boolean;
    } = {};

    if (typeof body.categoryId === 'string' && body.categoryId.trim()) {
      data.categoryId = body.categoryId.trim();
    }
    if (typeof body.name === 'string' && body.name.trim()) {
      data.name = body.name.trim();
    }
    if (body.description !== undefined) {
      data.description = typeof body.description === 'string' ? body.description.trim() || null : null;
    }
    if (body.durationMinutes !== undefined) {
      data.durationMinutes = Math.max(10, Math.round(Number(body.durationMinutes) || 60));
    }
    if (body.priceInr !== undefined) {
      const parsed = Math.round(Number(body.priceInr));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return NextResponse.json({ error: 'Price must be greater than ₹0.' }, { status: 400 });
      }
      data.priceInr = parsed;
    }
    if (typeof body.isFeatured === 'boolean') data.isFeatured = body.isFeatured;
    if (typeof body.isActive === 'boolean') data.isActive = body.isActive;

    const service = await prisma.service.update({
      where: { id },
      data,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        _count: { select: { appointments: true, packageItems: true, queueEntries: true } },
      },
    });

    return NextResponse.json({ service });
  } catch (error) {
    console.error('PATCH /api/admin/services failed:', error);
    return NextResponse.json({ error: 'Unable to update record.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['SUPER_ADMIN', 'MANAGER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const id = req.nextUrl.searchParams.get('id')?.trim() || '';
    const entity = req.nextUrl.searchParams.get('entity')?.trim() || 'service';
    if (!id) {
      return NextResponse.json({ error: 'ID is required.' }, { status: 400 });
    }

    if (entity === 'category') {
      const svcCount = await prisma.service.count({ where: { categoryId: id } });
      if (svcCount > 0) {
        return NextResponse.json(
          { error: `Move or delete ${svcCount} service(s) in this category first.` },
          { status: 409 }
        );
      }
      await prisma.serviceCategory.delete({ where: { id } });
      return NextResponse.json({ deleted: true });
    }

    const svc = await prisma.service.findUnique({
      where: { id },
      include: { _count: { select: { appointments: true, queueEntries: true } } },
    });
    if (!svc) {
      return NextResponse.json({ error: 'Service not found.' }, { status: 404 });
    }

    if (svc._count.appointments > 0 || svc._count.queueEntries > 0) {
      await prisma.service.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        deleted: false,
        archived: true,
        message: 'Service is linked to past bookings/walk-ins, so it was hidden instead of deleted.',
      });
    }

    await prisma.service.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/admin/services failed:', error);
    return NextResponse.json({ error: 'Unable to delete record.' }, { status: 500 });
  }
}
