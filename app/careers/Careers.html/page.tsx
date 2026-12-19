import React from 'react';
import { prisma } from '@/lib/prisma';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import CareersClient from '@/components/CareersClient';

import { DEFAULT_JOBS, DEFAULT_SITE_SETTINGS } from '@/lib/default-catalog';

export const dynamic = 'force-dynamic';

export default async function CareersPage() {
  let jobs: Array<{
    id: string;
    title: string;
    department: string;
    location: string;
    type: string;
    experience: string;
    description: string;
  }> = DEFAULT_JOBS;
  let settings: typeof DEFAULT_SITE_SETTINGS | null = DEFAULT_SITE_SETTINGS;

  if (process.env.DATABASE_URL?.trim()) {
    try {
      const [dbJobs, dbSettings] = await Promise.all([
        prisma.jobOpening.findMany({
          where: { isActive: true },
          orderBy: { createdAt: 'asc' },
        }),
        prisma.siteSetting.findUnique({ where: { id: 'default' } }),
      ]);
      if (dbJobs.length > 0) jobs = dbJobs;
      if (dbSettings) settings = dbSettings;
    } catch (error) {
      console.error('Careers page DB warning:', error);
    }
  }

  return (
    <div className="bg-crisp-ivory text-royal-text font-body min-h-screen flex flex-col">
      <PublicHeader activePath="careers" />
      <CareersClient jobs={jobs} />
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
