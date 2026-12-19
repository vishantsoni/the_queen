'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import { formatInr } from '@/lib/format';

interface PartnerData {
  partner: {
    id: string;
    referralCode: string;
    instagramHandle: string | null;
    upiId: string | null;
    commissionRate: number;
    totalEarningsInr: number;
    pendingPayoutInr: number;
    user: { name: string; email: string | null; phone: string };
  } | null;
  packages: Array<{
    id: string;
    name: string;
    description: string;
    packagePriceInr: number;
    channel: string;
    affiliateCommissionType: string;
    affiliateCommissionValue: number;
  }>;
  referrals: Array<{
    id: string;
    invoiceNumber: string;
    customerName: string;
    totalInr: number;
    createdAt: string;
  }>;
  appointments: Array<{
    id: string;
    bookingCode: string;
    totalInr: number;
    status: string;
    customer: { name: string };
    package: { name: string } | null;
    service: { name: string } | null;
  }>;
}

export default function AffiliateDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<PartnerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/affiliate/dashboard', { credentials: 'include' })
      .then((r) => {
        if (r.status === 401 || r.status === 403) {
          router.push('/login/CustomerLogin.html?redirect=/affiliate-dashboard/AffiliateDashboard.html');
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d) setData(d);
      })
      .finally(() => setLoading(false));
  }, [router]);

  function copyReferralLink() {
    if (!data?.partner) return;
    const url = `${window.location.origin}/booking/AppointmentBooking.html?ref=${data.partner.referralCode}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="bg-crisp-ivory text-royal-text font-body min-h-screen flex flex-col">
      <PublicHeader activePath="affiliate" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-gutter-xl py-8 sm:py-10 flex flex-col gap-6 sm:gap-gutter-xl">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md pb-gutter-md border-b border-royal-border">
          <div>
            <span className="font-label text-label-md uppercase tracking-widest text-accent-text">
              Royal Circle Partner Portal
            </span>
            <h1 className="font-royal text-royal-headline text-royal-text">
              Affiliate Performance &amp; Payouts
            </h1>
          </div>
          {data?.partner && (
            <div className="flex items-center gap-gutter-sm">
              <span className="px-3 py-1.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm font-semibold">
                Code: {data.partner.referralCode} ({data.partner.commissionRate}% Base)
              </span>
              <button
                type="button"
                onClick={copyReferralLink}
                className="px-4 py-2 rounded-lg bg-matte-black text-champagne-gold font-label text-label-md font-semibold"
              >
                {copied ? 'Link Copied ✓' : 'Copy Referral Link'}
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant">
            Loading partner analytics...
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
              <div className="bg-light-surface-card border border-royal-border rounded-lg p-gutter-lg flex flex-col gap-1 shadow-sm">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Referral Code
                </span>
                <p className="font-royal text-royal-headline text-royal-text mt-1">
                  {data?.partner?.referralCode || '—'}
                </p>
                <span className="font-label text-label-sm text-accent-text">
                  {data?.partner?.instagramHandle || 'Active Partner'}
                </span>
              </div>

              <div className="bg-light-surface-card border border-royal-border rounded-lg p-gutter-lg flex flex-col gap-1 shadow-sm">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Confirmed Referrals
                </span>
                <p className="font-royal text-royal-headline text-royal-text tabular-nums mt-1">
                  {(data?.referrals.length || 0) + (data?.appointments.length || 0)}
                </p>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Tracked Invoices &amp; Bookings
                </span>
              </div>

              <div className="bg-light-surface-card border border-royal-border rounded-lg p-gutter-lg flex flex-col gap-1 shadow-sm">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Pending Payout
                </span>
                <p className="font-royal text-royal-headline text-royal-text tabular-nums mt-1">
                  {formatInr(data?.partner?.pendingPayoutInr || 0)}
                </p>
                <span className="px-2 py-0.5 self-start rounded-full bg-warning-container text-on-warning-container font-label text-label-sm font-medium">
                  UPI: {data?.partner?.upiId || 'Not set'}
                </span>
              </div>

              <div className="bg-matte-black text-ivory-text border border-antique-gold/50 rounded-lg p-gutter-lg flex flex-col gap-1 shadow-sm">
                <span className="font-label text-label-md text-champagne-gold">
                  Total Earnings
                </span>
                <p className="font-royal text-royal-headline text-champagne-gold tabular-nums mt-1">
                  {formatInr(data?.partner?.totalEarningsInr || 0)}
                </p>
                <span className="font-label text-label-sm text-ivory-text/75">
                  Lifetime Commission
                </span>
              </div>
            </section>

            {/* Partner-Exclusive & Both-Channel Packages */}
            <section className="bg-light-surface-card border border-royal-border rounded-lg p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-royal-text">
                  Commission-Eligible Packages
                </h2>
                <span className="font-label text-label-sm text-accent-text">
                  Channels: Affiliate &amp; Both
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                {(data?.packages || []).map((pkg) => {
                  const estEarn =
                    pkg.affiliateCommissionType === 'PERCENTAGE'
                      ? Math.round((pkg.packagePriceInr * pkg.affiliateCommissionValue) / 100)
                      : pkg.affiliateCommissionValue;
                  return (
                    <div
                      key={pkg.id}
                      className="p-gutter-md rounded-lg border border-royal-border bg-crisp-ivory flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">
                            {pkg.channel}
                          </span>
                          <span className="font-label text-label-sm font-semibold text-on-success-container tabular-nums">
                            Earn {formatInr(estEarn)}
                          </span>
                        </div>
                        <h3 className="font-title text-title-md text-royal-text mt-2">{pkg.name}</h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                          {pkg.description}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-royal-border flex items-center justify-between">
                        <span className="font-title text-title-md tabular-nums">
                          {formatInr(pkg.packagePriceInr)}
                        </span>
                        <Link
                          href={`/booking/AppointmentBooking.html?packageId=${pkg.id}&ref=${data?.partner?.referralCode || ''}`}
                          className="font-label text-label-sm font-semibold text-accent-text hover:underline"
                        >
                          Share Booking Link →
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
