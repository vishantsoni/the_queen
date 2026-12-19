'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { formatInr } from '@/lib/format';

interface ProfileData {
  user: { id: string; name: string; email: string | null; phone: string; role: string } | null;
  appointments: Array<{
    id: string;
    bookingCode: string;
    scheduledAt: string;
    status: string;
    totalInr: number;
    service: { name: string } | null;
    package: { name: string } | null;
    stylist: { name: string } | null;
  }>;
  customerPackages: Array<{
    id: string;
    sittingsTotal: number;
    sittingsRemaining: number;
    expiresAt: string;
    status: string;
    package: { name: string; description: string };
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    totalInr: number;
    gstApplied: boolean;
    paymentMethod: string;
    createdAt: string;
  }>;
  reviews: Array<{
    id: string;
    serviceName: string;
    rating: number;
    comment: string;
    createdAt: string;
  }>;
}

export default function CustomerDashboardPage() {
  const router = useRouter();
  const [section, setSection] = useState<'appointments' | 'packages' | 'invoices' | 'reviews'>(
    'appointments'
  );
  const [data, setData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile() {
    const res = await fetch('/api/profile', { credentials: 'include' });
    if (res.status === 401) {
      router.push('/login/CustomerLogin.html?redirect=/profile/CustomerDashboard.html');
      return;
    }
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function cancelBooking(appointmentId: string) {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
      credentials: 'include',
      body: JSON.stringify({ appointmentId, action: 'cancel' }),
    });
    if (res.ok) {
      loadProfile();
    }
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    router.push('/home/Home.html');
    router.refresh();
  }

  const initials = data?.user?.name
    ? data.user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'TQ';

  return (
    <div className="bg-crisp-ivory text-royal-text font-body min-h-screen flex flex-col">
      <PublicHeader activePath="profile" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-gutter-xl py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-gutter-xl items-start">
        {/* Left Sidebar */}
        <aside className="lg:col-span-3 bg-light-surface-card border border-royal-border rounded-lg p-gutter-lg flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-md pb-gutter-md border-b border-royal-border">
            <div className="w-12 h-12 rounded-full bg-matte-black text-champagne-gold flex items-center justify-center font-royal text-title-lg font-semibold shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <h2 className="font-headline text-title-md text-royal-text font-semibold truncate">
                {data?.user?.name || 'Guest Member'}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                +91 {data?.user?.phone || '—'}
              </p>
              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">
                Royal Privé Member
              </span>
            </div>
          </div>

          <nav aria-label="Account sections" className="flex flex-col gap-1">
            {[
              { id: 'appointments', label: 'My Appointments', icon: 'calendar_month' },
              { id: 'packages', label: 'My Packages & Services', icon: 'loyalty' },
              { id: 'invoices', label: 'My Invoices', icon: 'receipt_long' },
              { id: 'reviews', label: 'My Reviews', icon: 'star' },
            ].map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id as typeof section)}
                  className={
                    active
                      ? 'flex items-center gap-gutter-sm px-3.5 py-2.5 rounded-lg bg-matte-black text-ivory-text font-label text-label-md font-medium text-left'
                      : 'flex items-center gap-gutter-sm px-3.5 py-2.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container font-label text-label-md font-medium text-left transition-colors'
                  }
                >
                  <span
                    className={`material-symbols-outlined text-body-lg ${active ? 'text-champagne-gold' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2 rounded-lg border border-royal-border text-royal-text font-label text-label-md hover:bg-light-surface-container"
          >
            Sign Out
          </button>
        </aside>

        {/* Right Workspace */}
        <section className="lg:col-span-9 flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase tracking-widest text-accent-text">
                Personal Sanctuary
              </span>
              <h1 className="font-royal text-royal-headline text-royal-text">
                My Beauty &amp; Rituals Dashboard
              </h1>
            </div>
            <Link
              href="/booking/AppointmentBooking.html"
              className="px-gutter-lg py-2.5 rounded-lg bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-md font-semibold"
            >
              + Book New Ritual
            </Link>
          </div>

          {loading ? (
            <div className="bg-light-surface-card border border-royal-border rounded-lg p-gutter-xl text-center">
              Loading your studio profile...
            </div>
          ) : (
            <>
              {section === 'appointments' && (
                <div className="bg-light-surface-card border border-royal-border rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
                  <h2 className="font-headline text-headline-sm text-royal-text">
                    My Appointments
                  </h2>
                  {data?.appointments.length ? (
                    <div className="flex flex-col gap-3">
                      {data.appointments.map((appt) => (
                        <div
                          key={appt.id}
                          className="p-gutter-md rounded-lg border border-royal-border bg-crisp-ivory flex flex-wrap items-center justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-title text-title-md text-royal-text">
                                {appt.service?.name || appt.package?.name || 'Salon Ritual'}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">
                                {appt.status}
                              </span>
                            </div>
                            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5 tabular-nums">
                              {new Date(appt.scheduledAt).toLocaleString('en-IN')} · Ref:{' '}
                              {appt.bookingCode} · Stylist: {appt.stylist?.name || 'Studio Assigned'}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-title text-title-md tabular-nums">
                              {formatInr(appt.totalInr)}
                            </span>
                            {(appt.status === 'CONFIRMED' || appt.status === 'PENDING') && (
                              <button
                                type="button"
                                onClick={() => cancelBooking(appt.id)}
                                className="px-3 py-1.5 rounded border border-danger/40 text-danger font-label text-label-sm hover:bg-danger-container"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      No appointments yet. Reserve your first luxury suite today.
                    </p>
                  )}
                </div>
              )}

              {section === 'packages' && (
                <div className="bg-light-surface-card border border-royal-border rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
                  <h2 className="font-headline text-headline-sm text-royal-text">
                    Active Packages &amp; Sittings
                  </h2>
                  {data?.customerPackages.length ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      {data.customerPackages.map((cp) => (
                        <div
                          key={cp.id}
                          className="p-gutter-lg rounded-lg border border-antique-gold/50 bg-crisp-ivory flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="font-title text-title-md text-royal-text">
                              {cp.package.name}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                              {cp.sittingsRemaining} / {cp.sittingsTotal} Left
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {cp.package.description}
                          </p>
                          <p className="font-label text-label-sm text-accent-text">
                            Valid until {new Date(cp.expiresAt).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      No active multi-sitting packages found.
                    </p>
                  )}
                </div>
              )}

              {section === 'invoices' && (
                <div className="bg-light-surface-card border border-royal-border rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
                  <h2 className="font-headline text-headline-sm text-royal-text">My Invoices</h2>
                  {data?.invoices.length ? (
                    <div className="divide-y divide-royal-border">
                      {data.invoices.map((inv) => (
                        <div key={inv.id} className="py-3 flex items-center justify-between">
                          <div>
                            <p className="font-title text-title-md text-royal-text tabular-nums">
                              {inv.invoiceNumber}
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              {new Date(inv.createdAt).toLocaleDateString('en-IN')} ·{' '}
                              {inv.paymentMethod} · {inv.gstApplied ? 'Tax Invoice' : 'Studio Receipt'}
                            </p>
                          </div>
                          <span className="font-title text-title-md tabular-nums">
                            {formatInr(inv.totalInr)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      No studio invoices recorded yet.
                    </p>
                  )}
                </div>
              )}

              {section === 'reviews' && (
                <div className="bg-light-surface-card border border-royal-border rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-headline-sm text-royal-text">My Reviews</h2>
                    <Link
                      href="/reviews/Reviews.html"
                      className="font-label text-label-md text-accent-text hover:underline"
                    >
                      Write a Review →
                    </Link>
                  </div>
                  {data?.reviews.length ? (
                    <div className="flex flex-col gap-3">
                      {data.reviews.map((r) => (
                        <div
                          key={r.id}
                          className="p-gutter-md rounded-lg border border-royal-border bg-crisp-ivory"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-title text-title-md">{r.serviceName}</span>
                            <span className="font-label text-label-sm text-accent-text">
                              {r.rating} / 5 ★
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                            “{r.comment}”
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      You have not submitted any reviews yet.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
