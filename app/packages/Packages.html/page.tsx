import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatInr } from '@/lib/format';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';

import { DEFAULT_PACKAGES, DEFAULT_SITE_SETTINGS } from '@/lib/default-catalog';

export const dynamic = 'force-dynamic';

export default async function LuxuryPackagesPage() {
  let packages: Array<{
    id: string;
    name: string;
    description: string;
    regularPriceInr: number;
    packagePriceInr: number;
    validityDays: number;
    totalSittings: number;
    badgeText: string | null;
    channel: string;
    items: Array<{ id: string; quantity: number; service: { name: string } }>;
  }> = DEFAULT_PACKAGES;
  let settings: typeof DEFAULT_SITE_SETTINGS | null = DEFAULT_SITE_SETTINGS;

  if (process.env.DATABASE_URL?.trim()) {
    try {
      const [dbPackages, dbSettings] = await Promise.all([
        prisma.package.findMany({
          where: {
            isActive: true,
            channel: { in: ['WEBSITE', 'BOTH'] },
          },
          include: {
            items: { include: { service: { select: { name: true } } } },
          },
          orderBy: [{ isFeatured: 'desc' }, { packagePriceInr: 'asc' }],
        }),
        prisma.siteSetting.findUnique({ where: { id: 'default' } }),
      ]);
      if (dbPackages.length > 0) packages = dbPackages;
      if (dbSettings) settings = dbSettings;
    } catch (error) {
      console.error('Packages page DB warning:', error);
    }
  }

  return (
    <div className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col">
      <PublicHeader activePath="packages" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-gutter-xl py-8 sm:py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-10">
          <div>
            <span className="font-label text-label-md uppercase tracking-wider text-accent-text">
              Multi-Sitting Atelier Suites
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface mt-1">
              Curated Luxury Packages
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1 max-w-2xl">
              Pre-bridal countdowns, restorative hair series, and clinical skin transformations with complimentary member privileges.
            </p>
          </div>
          <Link
            href="/booking/AppointmentBooking.html"
            className="inline-flex items-center gap-1.5 font-label text-label-lg text-accent-text hover:text-light-on-surface"
          >
            <span>Need Custom Bridal Consultation?</span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {packages.map((pkg) => {
            const savings = Math.max(0, pkg.regularPriceInr - pkg.packagePriceInr);
            return (
              <article
                key={pkg.id}
                className="bg-light-surface-card border border-warm-border rounded p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-lg hover:border-accent transition-colors h-full"
              >
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface font-label text-label-sm">
                      {pkg.badgeText || 'Curated Suite'}
                    </span>
                    {savings > 0 && (
                      <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
                        Save {formatInr(savings)}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="font-headline text-headline-sm text-light-on-surface">
                      {pkg.name}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                      {pkg.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-gutter-md py-2 px-3 rounded-sm bg-light-surface-container font-label text-label-md text-light-on-surface tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <span className="material-symbols-outlined text-body-md text-accent-text" aria-hidden="true">
                        event_repeat
                      </span>{' '}
                      {pkg.totalSittings} Sittings
                    </span>
                    <span className="text-light-outline">·</span>
                    <span className="inline-flex items-center gap-1">
                      <span className="material-symbols-outlined text-body-md text-accent-text" aria-hidden="true">
                        calendar_today
                      </span>{' '}
                      {pkg.validityDays} Days Validity
                    </span>
                  </div>

                  {pkg.items.length > 0 && (
                    <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-light-on-surface">
                      {pkg.items.map((item) => (
                        <li key={item.id} className="flex items-center gap-gutter-xs">
                          <span className="material-symbols-outlined text-success text-title-md" aria-hidden="true">
                            check_circle
                          </span>
                          <span>
                            {item.quantity > 1 ? `${item.quantity}x ` : ''}
                            {item.service.name}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <footer className="pt-gutter-md border-t border-warm-border flex items-center justify-between gap-gutter-md">
                  <div>
                    <div className="font-headline text-headline-sm text-light-on-surface tabular-nums">
                      {formatInr(pkg.packagePriceInr)}
                    </div>
                    {pkg.regularPriceInr > pkg.packagePriceInr && (
                      <div className="font-body text-body-sm text-light-on-surface-variant line-through tabular-nums">
                        {formatInr(pkg.regularPriceInr)}
                      </div>
                    )}
                  </div>
                  <Link
                    href={`/booking/AppointmentBooking.html?packageId=${pkg.id}`}
                    className="inline-flex items-center justify-center px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors"
                  >
                    Book Package
                  </Link>
                </footer>
              </article>
            );
          })}
        </div>
      </main>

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
