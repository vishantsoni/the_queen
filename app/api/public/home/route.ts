import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const [settings, featuredServices, featuredPackages, reviews, stylists] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: 'default' } }),
      prisma.service.findMany({
        where: { isActive: true, isFeatured: true },
        include: { category: true },
        orderBy: { priceInr: 'asc' },
        take: 6,
      }),
      prisma.package.findMany({
        where: {
          isActive: true,
          channel: { in: ['WEBSITE', 'BOTH'] },
        },
        include: {
          items: { include: { service: true } },
        },
        orderBy: [{ isFeatured: 'desc' }, { packagePriceInr: 'asc' }],
        take: 3,
      }),
      prisma.review.findMany({
        where: { isApproved: true, isFeatured: true },
        orderBy: { createdAt: 'desc' },
        take: 3,
      }),
      prisma.user.findMany({
        where: { role: 'STYLIST', isActive: true },
        select: { id: true, name: true, specialty: true },
      }),
    ]);

    return NextResponse.json({
      settings,
      featuredServices,
      featuredPackages,
      reviews,
      stylists,
    });
  } catch (error) {
    console.error('GET /api/public/home failed:', error);
    return NextResponse.json({ error: 'Unable to load studio home data.' }, { status: 500 });
  }
}
