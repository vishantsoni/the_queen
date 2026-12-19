import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const cat = req.nextUrl.searchParams.get('cat')?.trim().toLowerCase() || '';

    const categories = await prisma.serviceCategory.findMany({
      where: {
        isActive: true,
        ...(cat && cat !== 'all' ? { slug: cat } : {}),
      },
      orderBy: { sortOrder: 'asc' },
      include: {
        services: {
          where: { isActive: true },
          orderBy: { priceInr: 'asc' },
        },
      },
    });

    const allCategories = await prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true, slug: true },
    });

    const settings = await prisma.siteSetting.findUnique({ where: { id: 'default' } });

    return NextResponse.json({ categories, allCategories, settings });
  } catch (error) {
    console.error('GET /api/public/services failed:', error);
    return NextResponse.json({ error: 'Unable to load services.' }, { status: 500 });
  }
}
