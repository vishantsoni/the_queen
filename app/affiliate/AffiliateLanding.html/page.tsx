import React from 'react';
import { prisma } from '@/lib/prisma';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import AffiliateLandingClient from '@/components/AffiliateLandingClient';

import { DEFAULT_PACKAGES, DEFAULT_SITE_SETTINGS } from '@/lib/default-catalog';

export const dynamic = 'force-dynamic';

export default async function AffiliateLandingPage() {
  let featuredPackages: Array<{
    id: string;
    name: string;
    packagePriceInr: number;
    affiliateCommissionType: string;
    affiliateCommissionValue: number;
  }> = DEFAULT_PACKAGES;
  let settings: typeof DEFAULT_SITE_SETTINGS | null = DEFAULT_SITE_SETTINGS;

  if (process.env.DATABASE_URL?.trim()) {
    try {
      const [dbPkgs, dbSettings] = await Promise.all([
        prisma.package.findMany({
          where: { isActive: true, channel: { in: ['AFFILIATE', 'BOTH'] } },
          select: {
            id: true,
            name: true,
            packagePriceInr: true,
            affiliateCommissionType: true,
            affiliateCommissionValue: true,
          },
          take: 3,
        }),
        prisma.siteSetting.findUnique({ where: { id: 'default' } }),
      ]);
      if (dbPkgs.length > 0) featuredPackages = dbPkgs;
      if (dbSettings) settings = dbSettings;
    } catch (error) {
      console.error('Affiliate landing DB warning:', error);
    }
  }

  return (
    <div className="bg-crisp-ivory text-royal-text font-body min-h-screen flex flex-col">
      <PublicHeader activePath="affiliate" />
      <AffiliateLandingClient featuredPackages={featuredPackages} />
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
