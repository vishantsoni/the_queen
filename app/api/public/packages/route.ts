import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import type { PackageChannel } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const channelParam = req.nextUrl.searchParams.get('channel')?.toUpperCase();
    let channels: PackageChannel[] = ['WEBSITE', 'BOTH'];
    if (channelParam === 'AFFILIATE') {
      channels = ['AFFILIATE', 'BOTH'];
    } else if (channelParam === 'ALL') {
      channels = ['WEBSITE', 'AFFILIATE', 'BOTH'];
    }

    const packages = await prisma.package.findMany({
      where: {
        isActive: true,
        channel: { in: channels },
      },
      include: {
        items: {
          include: { service: true },
        },
      },
      orderBy: [{ isFeatured: 'desc' }, { packagePriceInr: 'asc' }],
    });

    const settings = await prisma.siteSetting.findUnique({ where: { id: 'default' } });

    return NextResponse.json({ packages, settings });
  } catch (error) {
    console.error('GET /api/public/packages failed:', error);
    return NextResponse.json({ error: 'Unable to load packages.' }, { status: 500 });
  }
}
