'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatDuration, formatInr } from '@/lib/format';

export interface ServiceItem {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceInr: number;
  categoryName: string;
  categorySlug: string;
}

export interface CategoryChip {
  id: string;
  name: string;
  slug: string;
}

interface Props {
  services: ServiceItem[];
  categories: CategoryChip[];
  initialCategory: string;
}

export default function ServicesRateCardClient({
  services,
  categories,
  initialCategory,
}: Props) {
  const [activeCat, setActiveCat] = useState(initialCategory || 'all');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    return services.filter((svc) => {
      const catMatch = activeCat === 'all' || svc.categorySlug.toLowerCase() === activeCat.toLowerCase();
      const q = query.trim().toLowerCase();
      const textMatch =
        !q ||
        svc.name.toLowerCase().includes(q) ||
        (svc.description || '').toLowerCase().includes(q) ||
        svc.categoryName.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [services, activeCat, query]);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedIds.includes(s.id)),
    [services, selectedIds]
  );

  const totalPrice = selectedServices.reduce((sum, s) => sum + s.priceInr, 0);
  const totalDuration = selectedServices.reduce((sum, s) => sum + s.durationMinutes, 0);

  function toggleService(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const bookingHref =
    selectedIds.length > 0
      ? `/booking/AppointmentBooking.html?serviceIds=${encodeURIComponent(selectedIds.join(','))}&serviceId=${encodeURIComponent(selectedIds[0])}`
      : '/booking/AppointmentBooking.html';

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-gutter-xl py-8 sm:py-12 pb-28 lg:pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-8">
        <div>
          <span className="font-label text-label-md uppercase tracking-wider text-accent-text">
            Transparent Studio Menu
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface mt-1">
            Services &amp; Rate Card
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Select individual treatments to preview duration and reserve your private suite.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <span
            className="material-symbols-outlined text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 text-body-lg"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rituals, facials, bridal..."
            className="w-full pl-10 pr-3.5 py-2.5 rounded border border-warm-border bg-light-surface-card font-body text-body-md text-light-on-surface focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap items-center gap-gutter-sm mb-8">
        <button
          type="button"
          onClick={() => setActiveCat('all')}
          className={`px-4 py-2 rounded-full font-label text-label-md transition-colors cursor-pointer touch-manipulation ${
            activeCat === 'all'
              ? 'bg-light-primary text-light-on-primary'
              : 'bg-light-surface-card border border-warm-border text-light-on-surface-variant hover:border-accent'
          }`}
        >
          All Services
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCat(cat.slug)}
            className={`px-4 py-2 rounded-full font-label text-label-md transition-colors cursor-pointer touch-manipulation ${
              activeCat.toLowerCase() === cat.slug.toLowerCase()
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-card border border-warm-border text-light-on-surface-variant hover:border-accent'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-md">
          {filtered.map((svc) => {
            const added = selectedIds.includes(svc.id);
            return (
              <article
                key={svc.id}
                className={`bg-light-surface-card border rounded p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md transition-colors ${
                  added ? 'border-accent ring-1 ring-accent/30' : 'border-warm-border hover:border-accent'
                }`}
              >
                <div className="flex flex-col gap-1 max-w-xl">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      {svc.name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container font-label text-label-sm text-light-on-surface-variant">
                      {svc.categoryName}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {svc.description}
                  </p>
                  <span className="font-label text-label-md text-light-on-surface-variant mt-1 inline-flex items-center gap-1 tabular-nums">
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      schedule
                    </span>
                    <span>{formatDuration(svc.durationMinutes)}</span>
                  </span>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-gutter-sm shrink-0">
                  <span className="font-title text-title-lg text-light-on-surface tabular-nums">
                    {formatInr(svc.priceInr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleService(svc.id)}
                    className={
                      added
                        ? 'px-gutter-md py-2 rounded bg-accent text-on-accent font-label text-label-lg transition-colors whitespace-nowrap cursor-pointer touch-manipulation'
                        : 'px-gutter-md py-2 rounded border border-warm-border bg-light-surface-card text-light-on-surface font-label text-label-lg hover:border-accent hover:bg-accent-container transition-colors whitespace-nowrap cursor-pointer touch-manipulation'
                    }
                  >
                    {added ? 'Added ✓' : 'Add +'}
                  </button>
                </div>
              </article>
            );
          })}

          {filtered.length === 0 && (
            <div className="bg-light-surface-card border border-warm-border rounded p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
              No rituals match your current filter. Try clearing the search or choosing another category.
            </div>
          )}
        </div>

        {/* Sticky Right-Side Booking Summary Bar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-28">
          <div className="bg-light-surface-card border border-warm-border rounded p-gutter-lg shadow-md flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-warm-border">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Booking Summary
              </h2>
              <div className="flex items-center gap-2">
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="font-label text-label-sm text-accent-text hover:text-light-on-surface underline cursor-pointer touch-manipulation"
                  >
                    Clear
                  </button>
                )}
                <span className="px-2.5 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm tabular-nums">
                  {selectedServices.length}{' '}
                  {selectedServices.length === 1 ? 'Service' : 'Services'}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {selectedServices.length > 0 ? (
                selectedServices.map((svc) => (
                  <div key={svc.id} className="flex items-center justify-between text-body-md gap-2">
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">{svc.name}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {formatDuration(svc.durationMinutes)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-title text-title-md text-light-on-surface tabular-nums">
                        {formatInr(svc.priceInr)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleService(svc.id)}
                        aria-label={`Remove ${svc.name}`}
                        className="text-light-on-surface-variant hover:text-danger p-1 cursor-pointer touch-manipulation"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          close
                        </span>
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Tap <strong>Add +</strong> on any ritual to calculate duration and total payable.
                </p>
              )}
            </div>

            <div className="pt-gutter-md border-t border-warm-border flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between text-body-sm text-light-on-surface-variant">
                <span>Estimated Duration</span>
                <span className="tabular-nums">{formatDuration(totalDuration)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md text-light-on-surface">
                  Total Payable
                </span>
                <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
                  {formatInr(totalPrice)}
                </span>
              </div>
            </div>

            <Link
              href={bookingHref}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors"
            >
              <span>{selectedServices.length > 0 ? 'Proceed to Book' : 'Choose in Booking Flow'}</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>
        </aside>
      </div>

      {/* Compact Mobile Sticky Checkout Bar when services are selected */}
      {selectedServices.length > 0 && (
        <div className="lg:hidden fixed bottom-16 left-4 right-4 z-30 bg-matte-black text-ivory-text border border-antique-gold/50 rounded-lg px-4 py-3 shadow-2xl flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-champagne-gold tabular-nums">
              {selectedServices.length} {selectedServices.length === 1 ? 'Ritual' : 'Rituals'} ·{' '}
              {formatDuration(totalDuration)}
            </span>
            <span className="font-headline text-title-lg text-ivory-text tabular-nums">
              {formatInr(totalPrice)}
            </span>
          </div>
          <Link
            href={bookingHref}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded bg-champagne-gold text-matte-black font-label text-label-md font-semibold whitespace-nowrap"
          >
            <span>Proceed to Book</span>
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>
      )}
    </main>
  );
}
