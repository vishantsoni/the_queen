import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatDuration, formatInr } from '@/lib/format';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';

import {
  DEFAULT_CATEGORIES,
  DEFAULT_PACKAGES,
  DEFAULT_REVIEWS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STYLISTS,
} from '@/lib/default-catalog';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let settings: typeof DEFAULT_SITE_SETTINGS | null = DEFAULT_SITE_SETTINGS;
  let categories: Array<{ id: string; name: string; slug: string; description: string | null }> =
    DEFAULT_CATEGORIES;
  let packages: Array<{
    id: string;
    name: string;
    description: string;
    regularPriceInr: number;
    packagePriceInr: number;
    validityDays: number;
    totalSittings: number;
    badgeText: string | null;
    items: Array<{ id: string; quantity: number; service: { name: string } }>;
  }> = DEFAULT_PACKAGES;
  let services: Array<{ id: string; name: string; priceInr: number }> = DEFAULT_SERVICES.slice(0, 8);
  let stylists: Array<{ id: string; name: string; specialty: string | null }> = DEFAULT_STYLISTS;
  let reviews: Array<{ id: string; authorName: string; serviceName: string; rating: number; comment: string }> =
    DEFAULT_REVIEWS.slice(0, 3);

  if (process.env.DATABASE_URL?.trim()) {
    try {
      const [dbSettings, dbCategories, dbPackages, dbServices, dbStylists, dbReviews] =
        await Promise.all([
          prisma.siteSetting.findUnique({ where: { id: 'default' } }),
          prisma.serviceCategory.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
            take: 4,
          }),
          prisma.package.findMany({
            where: { isActive: true, channel: { in: ['WEBSITE', 'BOTH'] } },
            include: { items: { include: { service: { select: { name: true } } } } },
            orderBy: [{ isFeatured: 'desc' }, { packagePriceInr: 'asc' }],
            take: 3,
          }),
          prisma.service.findMany({
            where: { isActive: true },
            select: { id: true, name: true, priceInr: true },
            orderBy: { priceInr: 'asc' },
            take: 8,
          }),
          prisma.user.findMany({
            where: { role: 'STYLIST', isActive: true },
            select: { id: true, name: true, specialty: true },
          }),
          prisma.review.findMany({
            where: { isApproved: true, isFeatured: true },
            orderBy: { createdAt: 'desc' },
            take: 3,
          }),
        ]);
      if (dbSettings) settings = dbSettings;
      if (dbCategories.length > 0) categories = dbCategories;
      if (dbPackages.length > 0) packages = dbPackages;
      if (dbServices.length > 0) services = dbServices;
      if (dbStylists.length > 0) stylists = dbStylists;
      if (dbReviews.length > 0) reviews = dbReviews;
    } catch (error) {
      console.error('Home page DB query warning:', error);
    }
  }

  const categoryImages = [
    '/home/images/image_2.png',
    '/home/images/image_3.png',
    '/home/images/image_4.png',
    '/home/images/image_5.png',
  ];

  return (
    <div className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col">
      <PublicHeader activePath="home" />

      <main className="flex-1">
        {/* Full-Width Edge-to-Edge Editorial Hero Banner */}
        <section className="relative w-full overflow-hidden border-b border-warm-border min-h-[540px] sm:min-h-[600px] lg:min-h-[640px] flex flex-col justify-end bg-matte-black">
          <img
            src="/home/images/image_1.png"
            alt="The Queen Salon & Studio sunlit luxury salon interior"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-matte-black/95 via-matte-black/65 to-matte-black/30" />

          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-gutter-xl py-8 sm:py-12 lg:py-16 flex flex-col gap-6 sm:gap-gutter-xl">
            <div className="max-w-2xl flex flex-col gap-3 sm:gap-gutter-md">
              <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-champagne-gold text-matte-black font-label text-label-sm sm:text-label-md shadow-sm">
                <span className="material-symbols-outlined text-body-sm sm:text-body-md" aria-hidden="true">
                  auto_awesome
                </span>
                <span>
                  {settings?.announcementText || 'Bandra West · Private Luxury Suites'}
                </span>
              </span>
              <h1 className="font-display text-display-lg-mobile sm:text-royal-display lg:text-display-lg text-ivory-text text-balance drop-shadow-sm">
                {settings?.heroTitle || 'Refined Beauty, Crafted for Your Moment'}
              </h1>
              <p className="font-body text-body-md sm:text-body-lg text-ivory-text/90 text-pretty max-w-xl">
                {settings?.heroSubtitle ||
                  'Bespoke bridal artistry, botanical hair rituals, and clinical skin therapies in an unhurried sanctuary.'}
              </p>
            </div>

            {/* Quick Booking Bar */}
            <form
              action="/booking/AppointmentBooking.html"
              method="GET"
              className="bg-light-surface-card/98 backdrop-blur-sm border border-warm-border rounded-md p-4 sm:p-gutter-md lg:p-gutter-lg shadow-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-gutter-md items-end"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Select Service
                </span>
                <select
                  name="serviceId"
                  className="w-full rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md text-light-on-surface focus:border-accent focus:outline-none"
                >
                  {services.length > 0 ? (
                    services.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {svc.name} ({formatInr(svc.priceInr)})
                      </option>
                    ))
                  ) : (
                    <option value="">Keratin Silk Ritual (₹6,800)</option>
                  )}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Preferred Date
                </span>
                <input
                  type="date"
                  name="date"
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  min={new Date().toISOString().slice(0, 10)}
                  className="w-full rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md text-light-on-surface focus:border-accent focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Choose Stylist
                </span>
                <select
                  name="stylistId"
                  className="w-full rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md text-light-on-surface focus:border-accent focus:outline-none"
                >
                  <option value="">Any Available Specialist</option>
                  {stylists.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.specialty ? `(${s.specialty})` : ''}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors"
              >
                <span>Book Now</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </form>
          </div>
        </section>

        {/* Service Category Cards */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-10 sm:py-14 lg:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-gutter-md mb-8 sm:mb-10">
            <div>
              <span className="font-label text-label-md uppercase tracking-wider text-accent-text">
                Curated Specialties
              </span>
              <h2 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface mt-1">
                Explore Our Atelier Rituals
              </h2>
            </div>
            <Link
              href="/services/ServicesRateCard.html"
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-accent-text hover:text-light-on-surface"
            >
              <span>View Full Rate Card</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-gutter-lg">
            {categories.map((cat, idx) => (
              <Link
                key={cat.id}
                href={`/services/ServicesRateCard.html?cat=${cat.slug}`}
                className="group bg-light-surface-card border border-warm-border rounded overflow-hidden shadow-sm hover:border-accent transition-all flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-light-surface-container">
                  <img
                    src={categoryImages[idx % categoryImages.length]}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-4 sm:p-gutter-lg flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-headline text-headline-sm text-light-on-surface">
                      {cat.name}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                      {cat.description}
                    </p>
                  </div>
                  <span className="font-label text-label-md text-accent-text inline-flex items-center gap-1 mt-2">
                    <span>Explore Rituals</span>
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Luxury Packages Strip */}
        <section className="bg-light-surface-container-low border-y border-warm-border py-10 sm:py-14 lg:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-10">
              <div>
                <span className="font-label text-label-md uppercase tracking-wider text-accent-text">
                  Bridal &amp; Glow Series
                </span>
                <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">
                  Signature Multi-Sitting Packages
                </h2>
              </div>
              <Link
                href="/packages/Packages.html"
                className="inline-flex items-center gap-1.5 font-label text-label-lg text-accent-text hover:text-light-on-surface"
              >
                <span>Compare All Packages</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {packages.map((pkg) => {
                const savings = Math.max(0, pkg.regularPriceInr - pkg.packagePriceInr);
                return (
                  <article
                    key={pkg.id}
                    className="bg-light-surface-card border border-warm-border rounded p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md hover:border-accent transition-colors"
                  >
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface font-label text-label-sm">
                          {pkg.badgeText || `${pkg.totalSittings} Sittings`}
                        </span>
                        {savings > 0 && (
                          <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
                            Save {formatInr(savings)}
                          </span>
                        )}
                      </div>
                      <h3 className="font-headline text-headline-sm text-light-on-surface">
                        {pkg.name}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {pkg.description}
                      </p>
                      <div className="text-body-sm text-light-on-surface-variant font-label">
                        {pkg.totalSittings} Sittings · {pkg.validityDays} Days Validity
                      </div>
                    </div>

                    <div className="pt-gutter-md border-t border-warm-border flex items-center justify-between gap-gutter-md">
                      <div>
                        <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
                          {formatInr(pkg.packagePriceInr)}
                        </span>
                        {pkg.regularPriceInr > pkg.packagePriceInr && (
                          <span className="ml-2 font-body text-body-sm text-light-on-surface-variant line-through tabular-nums">
                            {formatInr(pkg.regularPriceInr)}
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/booking/AppointmentBooking.html?packageId=${pkg.id}`}
                        className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-secondary transition-colors"
                      >
                        Book Package
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Gallery Showcase */}
        <section id="gallery" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-10 sm:py-14 lg:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-gutter-md mb-8 sm:mb-10">
            <div>
              <span className="font-label text-label-md uppercase tracking-wider text-accent-text">
                Inside The Studio
              </span>
              <h2 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface mt-1">
                Private Bridal Suites &amp; Atelier Lookbook
              </h2>
            </div>
            <Link
              href="/booking/AppointmentBooking.html"
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-accent-text hover:text-light-on-surface"
            >
              <span>Schedule a Suite Visit</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-gutter-lg">
            <div className="rounded-lg overflow-hidden border border-warm-border aspect-[16/10]">
              <img
                src="/home/images/image_6.png"
                alt="Editorial bridal transformation at The Queen"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-lg overflow-hidden border border-warm-border aspect-[16/10]">
              <img
                src="/home/images/image_7.png"
                alt="Private skincare and botanical hair therapy suite"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Verified Client Reviews */}
        <section className="bg-light-surface-container-low border-t border-warm-border py-10 sm:py-14 lg:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-gutter-md mb-8 sm:mb-10">
              <div>
                <span className="font-label text-label-md uppercase tracking-wider text-accent-text">
                  Client Reflections
                </span>
                <h2 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface mt-1">
                  Trusted by Brides &amp; Regulars
                </h2>
              </div>
              <Link
                href="/reviews/Reviews.html"
                className="inline-flex items-center gap-1.5 font-label text-label-lg text-accent-text hover:text-light-on-surface"
              >
                <span>Read All Reviews</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-light-surface-card border border-warm-border rounded p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-0.5 text-accent-text">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <span
                            key={idx}
                            className="material-symbols-outlined text-title-md"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            star
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                          verified
                        </span>
                        <span>Verified Visit</span>
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface">“{rev.comment}”</p>
                  </div>
                  <div className="pt-gutter-sm border-t border-warm-border flex items-center justify-between">
                    <span className="font-title text-title-md text-light-on-surface">
                      {rev.authorName}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {rev.serviceName}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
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
