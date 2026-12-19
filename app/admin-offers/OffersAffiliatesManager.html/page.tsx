'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';
import { formatInr } from '@/lib/format';

interface CouponItem {
  id: string;
  code: string;
  title: string;
  discountType: 'PERCENTAGE' | 'FLAT';
  discountValue: number;
  minBillInr: number;
  maxDiscountInr: number | null;
  usageCount: number;
  isActive: boolean;
}

interface AffiliateItem {
  id: string;
  referralCode: string;
  instagramHandle: string | null;
  commissionRate: number;
  totalEarningsInr: number;
  pendingPayoutInr: number;
  isApproved: boolean;
  user: { id: string; name: string; phone: string; email: string | null };
}

export default function OffersAffiliatesManagerPage() {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [affiliates, setAffiliates] = useState<AffiliateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FLAT'>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('15');
  const [minBillInr, setMinBillInr] = useState('3000');
  const [maxDiscountInr, setMaxDiscountInr] = useState('2500');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/offers', { credentials: 'include' });
      const data = (await res.json()) as {
        coupons?: CouponItem[];
        affiliates?: AffiliateItem[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Unable to load offers and affiliates.');
        return;
      }
      setCoupons(data.coupons || []);
      setAffiliates(data.affiliates || []);
    } catch {
      setError('Network error loading offers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/admin/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          code,
          title,
          discountType,
          discountValue: Number(discountValue) || 10,
          minBillInr: Number(minBillInr) || 0,
          maxDiscountInr: maxDiscountInr ? Number(maxDiscountInr) : null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to create coupon.');
        return;
      }
      setCode('');
      setTitle('');
      setShowCreate(false);
      await loadData();
    } catch {
      setError('Network error creating coupon.');
    }
  }

  async function toggleCoupon(coupon: CouponItem) {
    const res = await fetch('/api/admin/offers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ type: 'coupon', id: coupon.id, isActive: !coupon.isActive }),
    });
    if (res.ok) await loadData();
  }

  async function updateAffiliate(id: string, patch: { isApproved?: boolean; settlePayout?: boolean }) {
    const res = await fetch('/api/admin/offers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ type: 'affiliate', id, ...patch }),
    });
    if (res.ok) await loadData();
  }

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="offers" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
              Promotions &amp; Creators
            </span>
            <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
              Offers, Coupons &amp; Affiliate Payouts
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="px-4 py-2 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-md font-semibold shadow-sm"
          >
            {showCreate ? 'Close Form' : '+ Create Coupon'}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-gutter-xl flex flex-col gap-8">
          {error && (
            <div className="p-3.5 rounded-sm bg-danger-container text-on-danger-container text-body-sm">
              {error}
            </div>
          )}

          {showCreate && (
            <form
              onSubmit={handleCreateCoupon}
              className="bg-light-surface-card border border-antique-gold/50 rounded-md p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Promo Code *</span>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="BRIDALGLOW15"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm uppercase"
                />
              </label>
              <label className="flex flex-col gap-1 lg:col-span-2">
                <span className="font-label text-label-sm font-semibold">Offer Title *</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="15% Off Bridal Radiance Suites"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Type &amp; Value</span>
                <div className="flex gap-1.5">
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'PERCENTAGE' | 'FLAT')}
                    className="rounded-sm border border-royal-border bg-admin-bg px-2 py-2 text-body-sm"
                  >
                    <option value="PERCENTAGE">%</option>
                    <option value="FLAT">₹</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full rounded-sm border border-royal-border bg-admin-bg px-2.5 py-2 text-body-sm tabular-nums"
                  />
                </div>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Min Bill / Max ₹</span>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={minBillInr}
                    onChange={(e) => setMinBillInr(e.target.value)}
                    className="w-1/2 rounded-sm border border-royal-border bg-admin-bg px-2 py-2 text-body-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    value={maxDiscountInr}
                    onChange={(e) => setMaxDiscountInr(e.target.value)}
                    className="w-1/2 rounded-sm border border-royal-border bg-admin-bg px-2 py-2 text-body-sm tabular-nums"
                  />
                </div>
              </label>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-sm bg-matte-black text-champagne-gold font-label text-label-md font-semibold"
              >
                Save Coupon
              </button>
            </form>
          )}

          {/* Coupons Table */}
          <section className="bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-4 shadow-sm">
            <div>
              <h2 className="font-title text-title-lg text-royal-text">
                Active &amp; Scheduled Coupons
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Manage promo codes for online bookings and studio POS checkout
              </p>
            </div>

            {loading ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                Loading coupons...
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[660px]">
                  <thead>
                    <tr className="border-b border-royal-border font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                      <th className="py-3 pr-4">Code</th>
                      <th className="py-3 px-4">Title</th>
                      <th className="py-3 px-4">Value</th>
                      <th className="py-3 px-4">Min Bill</th>
                      <th className="py-3 px-4">Used</th>
                      <th className="py-3 pl-4 text-right">Active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-royal-border font-body text-body-md">
                    {coupons.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3.5 pr-4 font-semibold text-royal-text">{c.code}</td>
                        <td className="py-3.5 px-4 text-light-on-surface-variant">{c.title}</td>
                        <td className="py-3.5 px-4 font-semibold tabular-nums">
                          {c.discountType === 'PERCENTAGE'
                            ? `${c.discountValue}%`
                            : formatInr(c.discountValue)}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">{formatInr(c.minBillInr)}</td>
                        <td className="py-3.5 px-4 tabular-nums">{c.usageCount}</td>
                        <td className="py-3.5 pl-4 text-right">
                          <input
                            type="checkbox"
                            checked={c.isActive}
                            aria-label={`Toggle ${c.code}`}
                            onChange={() => toggleCoupon(c)}
                            className="rounded-sm text-antique-gold"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Affiliate Partners Table */}
          <section className="bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-4 shadow-sm">
            <div>
              <h2 className="font-title text-title-lg text-royal-text">
                Affiliate &amp; Influencer Partners ({affiliates.length})
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Approve partner profiles and settle pending commission balances
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[740px]">
                <thead>
                  <tr className="border-b border-royal-border font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                    <th className="py-3 pr-4">Partner</th>
                    <th className="py-3 px-4">Referral Code</th>
                    <th className="py-3 px-4">Rate</th>
                    <th className="py-3 px-4">Total Earned</th>
                    <th className="py-3 px-4">Pending Payout</th>
                    <th className="py-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-royal-border font-body text-body-sm">
                  {affiliates.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-royal-text">{a.user.name}</p>
                        <p className="text-light-on-surface-variant">
                          {a.instagramHandle || `+91 ${a.user.phone}`}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-sm bg-matte-black text-champagne-gold font-label text-label-sm font-semibold">
                          {a.referralCode}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">{a.commissionRate}%</td>
                      <td className="py-3.5 px-4 font-semibold tabular-nums">
                        {formatInr(a.totalEarningsInr)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-accent-text tabular-nums">
                        {formatInr(a.pendingPayoutInr)}
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateAffiliate(a.id, { isApproved: !a.isApproved })
                            }
                            className={`px-2.5 py-1 rounded-sm font-label text-label-sm ${
                              a.isApproved
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-warning-container text-on-warning-container'
                            }`}
                          >
                            {a.isApproved ? 'Approved' : 'Approve'}
                          </button>
                          {a.pendingPayoutInr > 0 && (
                            <button
                              type="button"
                              onClick={() => updateAffiliate(a.id, { settlePayout: true })}
                              className="px-2.5 py-1 rounded-sm bg-antique-gold text-matte-black font-label text-label-sm font-semibold"
                            >
                              Settle Payout
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
