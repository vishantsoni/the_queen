'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatInr } from '@/lib/format';

interface AffiliatePkg {
  id: string;
  name: string;
  packagePriceInr: number;
  affiliateCommissionType: string;
  affiliateCommissionValue: number;
}

export default function AffiliateLandingClient({
  featuredPackages,
}: {
  featuredPackages: AffiliatePkg[];
}) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [upiId, setUpiId] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/affiliate/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        credentials: 'include',
        body: JSON.stringify({ name, phone, email, instagramHandle, upiId, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration failed.');
      } else {
        router.push(data.redirectTo || '/affiliate-dashboard/AffiliateDashboard.html');
        router.refresh();
      }
    } catch {
      setError('Network error during partner registration.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex-1">
      {/* Dark Royal Hero */}
      <section className="relative bg-matte-black text-ivory-text border-b border-antique-gold/30 py-10 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <span className="self-start px-3 py-1 rounded-full border border-antique-gold/50 text-champagne-gold font-label text-label-sm uppercase tracking-widest">
              The Royal Circle Affiliate Program
            </span>
            <h1 className="font-royal text-royal-display-mobile lg:text-royal-display text-ivory-text">
              Share Luxury Beauty. Earn Effortless Commission.
            </h1>
            <p className="font-body text-body-md sm:text-body-lg text-ivory-text/80 max-w-xl">
              Partner with The Queen — Signature Studio by Bhoomika Sharma. Share exclusive bridal and skin packages with your audience and earn automated UPI payouts.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md pt-2">
              <a
                href="#register-form"
                className="inline-flex items-center gap-gutter-sm px-6 sm:px-gutter-xl py-3 rounded-lg bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-lg font-semibold transition-colors"
              >
                <span>Join as Partner</span>
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  arrow_downward
                </span>
              </a>
              <Link
                href="/affiliate-dashboard/AffiliateDashboard.html"
                className="inline-flex items-center gap-gutter-sm px-5 sm:px-gutter-lg py-3 rounded-lg border border-antique-gold/50 text-ivory-text hover:border-champagne-gold font-label text-label-lg transition-colors"
              >
                <span>Open Partner Dashboard</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-light-surface-card/5 border border-antique-gold/40 rounded-lg p-5 sm:p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between border-b border-antique-gold/25 pb-gutter-md">
              <span className="font-royal text-title-lg text-champagne-gold">
                Commission Highlights
              </span>
              <span className="material-symbols-outlined text-champagne-gold" aria-hidden="true">
                workspace_premium
              </span>
            </div>
            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="p-4 rounded-lg bg-matte-black border border-antique-gold/30">
                <p className="font-royal text-headline-sm sm:text-headline-md text-champagne-gold tabular-nums">
                  12% – 18%
                </p>
                <p className="font-body text-body-sm text-ivory-text/75 mt-1">
                  Per Confirmed Booking
                </p>
              </div>
              <div className="p-4 rounded-lg bg-matte-black border border-antique-gold/30">
                <p className="font-royal text-headline-sm sm:text-headline-md text-champagne-gold tabular-nums">
                  ₹4,500+
                </p>
                <p className="font-body text-body-sm text-ivory-text/75 mt-1">
                  Avg Bridal Referral Payout
                </p>
              </div>
            </div>
            {featuredPackages.length > 0 && (
              <div className="flex flex-col gap-2 text-body-sm text-ivory-text/80">
                <p className="font-label text-label-sm uppercase tracking-wider text-champagne-gold">
                  Active Partner Packages
                </p>
                {featuredPackages.map((pkg) => {
                  const estEarn =
                    pkg.affiliateCommissionType === 'PERCENTAGE'
                      ? Math.round((pkg.packagePriceInr * pkg.affiliateCommissionValue) / 100)
                      : pkg.affiliateCommissionValue;
                  return (
                    <div key={pkg.id} className="flex items-center justify-between">
                      <span>{pkg.name}</span>
                      <span className="text-champagne-gold font-semibold tabular-nums">
                        Earn {formatInr(estEarn)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Registration Form */}
      <section id="register-form" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-10 sm:py-16">
        <div className="bg-light-surface-card border border-royal-border rounded-lg p-5 sm:p-gutter-xl shadow-md flex flex-col gap-gutter-lg">
          <div>
            <span className="font-label text-label-md uppercase tracking-widest text-accent-text">
              Instant Partner Onboarding
            </span>
            <h2 className="font-royal text-royal-headline text-royal-text mt-1">
              Create Your Affiliate Partner Account
            </h2>
          </div>

          {error && (
            <div className="rounded bg-error-container text-on-error-container px-3.5 py-2.5 font-body text-body-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-royal-text font-semibold">
                Full Name
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rhea Kapoor"
                className="rounded border border-royal-border bg-crisp-ivory px-3.5 py-2.5 font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-royal-text font-semibold">
                10-Digit Mobile Number
              </span>
              <input
                type="tel"
                required
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9820451292"
                className="rounded border border-royal-border bg-crisp-ivory px-3.5 py-2.5 font-body text-body-md tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-royal-text font-semibold">
                Email Address
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rhea@example.in"
                className="rounded border border-royal-border bg-crisp-ivory px-3.5 py-2.5 font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-royal-text font-semibold">
                Instagram / Creator Handle
              </span>
              <input
                type="text"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
                placeholder="@rheakapooredits"
                className="rounded border border-royal-border bg-crisp-ivory px-3.5 py-2.5 font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-royal-text font-semibold">
                UPI ID for Payouts
              </span>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="rhea@okicici"
                className="rounded border border-royal-border bg-crisp-ivory px-3.5 py-2.5 font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-royal-text font-semibold">
                Create Partner Password
              </span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="rounded border border-royal-border bg-crisp-ivory px-3.5 py-2.5 font-body text-body-md"
              />
            </label>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-gutter-xl py-3 rounded-lg bg-matte-black hover:bg-royal-text text-champagne-gold font-label text-label-lg font-semibold transition-colors disabled:opacity-60"
              >
                {submitting ? 'Creating Partner Account...' : 'Activate Partner Dashboard'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
