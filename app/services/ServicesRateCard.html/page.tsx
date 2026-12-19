import React from 'react';
import { prisma } from '@/lib/prisma';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import ServicesRateCardClient from '@/components/ServicesRateCardClient';

import {
  DEFAULT_CATEGORIES,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
} from '@/lib/default-catalog';

export const dynamic = 'force-dynamic';

export default async function ServicesRateCardPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const params = await searchParams;
  const initialCategory = (params.cat || 'all').toLowerCase();

  let categories: Array<{ id: string; name: string; slug: string }> = DEFAULT_CATEGORIES.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
  }));
  let services: Array<{
    id: string;
    name: string;
    description: string | null;
    durationMinutes: number;
    priceInr: number;
    categoryName: string;
    categorySlug: string;
  }> = DEFAULT_SERVICES;
  let settings: typeof DEFAULT_SITE_SETTINGS | null = DEFAULT_SITE_SETTINGS;

  if (process.env.DATABASE_URL?.trim()) {
    try {
      const [cats, svcs, st] = await Promise.all([
        prisma.serviceCategory.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          select: { id: true, name: true, slug: true },
        }),
        prisma.service.findMany({
          where: { isActive: true },
          include: { category: true },
          orderBy: [{ category: { sortOrder: 'asc' } }, { priceInr: 'asc' }],
        }),
        prisma.siteSetting.findUnique({ where: { id: 'default' } }),
      ]);
      if (cats.length > 0) categories = cats;
      if (svcs.length > 0) {
        services = svcs.map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          durationMinutes: s.durationMinutes,
          priceInr: s.priceInr,
          categoryName: s.category.name,
          categorySlug: s.category.slug,
        }));
      }
      if (st) settings = st;
    } catch (error) {
      console.error('Services page DB warning:', error);
    }
  }

  return (
    <div className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col">
      <PublicHeader activePath="services" />
      <ServicesRateCardClient
        services={services}
        categories={categories}
        initialCategory={initialCategory}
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
