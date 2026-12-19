import React from 'react';
import { prisma } from '@/lib/prisma';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import BookingClient from '@/components/BookingClient';

import {
  DEFAULT_PACKAGES,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STYLISTS,
} from '@/lib/default-catalog';

export const dynamic = 'force-dynamic';

export default async function AppointmentBookingPage({
  searchParams,
}: {
  searchParams: Promise<{
    serviceId?: string;
    serviceIds?: string;
    packageId?: string;
    stylistId?: string;
    date?: string;
    ref?: string;
  }>;
}) {
  const params = await searchParams;
  const initialServiceIds = params.serviceIds
    ? params.serviceIds
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
    : params.serviceId
      ? [params.serviceId.trim()]
      : [];
  const todayStr = new Date().toISOString().slice(0, 10);

  let services: Array<{
    id: string;
    name: string;
    description: string | null;
    durationMinutes: number;
    priceInr: number;
    categoryName: string;
  }> = DEFAULT_SERVICES;
  let packages: Array<{
    id: string;
    name: string;
    description: string;
    packagePriceInr: number;
    totalSittings: number;
  }> = DEFAULT_PACKAGES;
  let stylists: Array<{ id: string; name: string; specialty: string | null }> = DEFAULT_STYLISTS;
  let settings: typeof DEFAULT_SITE_SETTINGS | null = DEFAULT_SITE_SETTINGS;

  if (process.env.DATABASE_URL?.trim()) {
    try {
      const [svcs, pkgs, stys, st] = await Promise.all([
        prisma.service.findMany({
          where: { isActive: true },
          include: { category: true },
          orderBy: [{ category: { sortOrder: 'asc' } }, { priceInr: 'asc' }],
        }),
        prisma.package.findMany({
          where: { isActive: true, channel: { in: ['WEBSITE', 'BOTH'] } },
          orderBy: { packagePriceInr: 'asc' },
        }),
        prisma.user.findMany({
          where: { role: 'STYLIST', isActive: true },
          select: { id: true, name: true, specialty: true },
        }),
        prisma.siteSetting.findUnique({ where: { id: 'default' } }),
      ]);
      if (svcs.length > 0) {
        services = svcs.map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          durationMinutes: s.durationMinutes,
          priceInr: s.priceInr,
          categoryName: s.category.name,
        }));
      }
      if (pkgs.length > 0) {
        packages = pkgs.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          packagePriceInr: p.packagePriceInr,
          totalSittings: p.totalSittings,
        }));
      }
      if (stys.length > 0) stylists = stys;
      if (st) settings = st;
    } catch (error) {
      console.error('Booking page DB warning:', error);
    }
  }

  return (
    <div className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col">
      <PublicHeader activePath="booking" />
      <BookingClient
        services={services}
        packages={packages}
        stylists={stylists}
        initialServiceId={params.serviceId || initialServiceIds[0] || ''}
        initialServiceIds={initialServiceIds}
        initialPackageId={params.packageId || ''}
        initialStylistId={params.stylistId || ''}
        initialDate={params.date || todayStr}
        minDate={todayStr}
        initialRef={params.ref || ''}
      />
      <PublicFooter
        phone={settings?.phone}
        email={settings?.email}
        address={settings?.address}
        hours={settings?.hours}
        whatsappNumber={settings?.whatsappNumber}
      />
    </div>
  );
}
