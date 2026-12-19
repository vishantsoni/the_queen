'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AdminSidebar from '@/components/AdminSidebar';
import { formatInr } from '@/lib/format';

interface AnalyticsData {
  range: string;
  kpis: {
    totalRevenueInr: number;
    totalBookings: number;
    walkInCount: number;
    onlineCount: number;
    walkInPct: number;
    onlinePct: number;
    avgBillValue: number;
    customersCount: number;
    totalUsersCount?: number;
    affiliatesCount?: number;
    invoicesCount: number;
  };
  leadSources: Array<{ label: string; amountInr: number }>;
  peakDays: Array<{ label: string; count: number }>;
  staffSales: Array<{
    id: string;
    name: string;
    specialty: string | null;
    servicesDone: number;
    revenueInr: number;
    targetInr: number;
    progressPct: number;
  }>;
}

export default function AnalyticsDashboardPage() {
  const [range, setRange] = useState<'today' | 'week' | 'month'>('month');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async (selectedRange: 'today' | 'week' | 'month') => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/analytics?range=${selectedRange}`, {
        credentials: 'include',
      });
      const json = (await res.json()) as AnalyticsData & { error?: string };
      if (!res.ok) {
        setError(json.error || 'Unable to load studio analytics.');
        return;
      }
      setData(json);
    } catch {
      setError('Network error loading studio analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(range);
  }, [range, loadAnalytics]);

  const totalLeadAmount = Math.max(
    1,
    data?.leadSources.reduce((acc, src) => acc + src.amountInr, 0) || 0
  );
  const maxPeakCount = Math.max(1, ...(data?.peakDays.map((d) => d.count) || [1]));

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="dashboard" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
              Executive Overview
            </span>
            <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
              Studio Analytics &amp; Performance
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['today', 'week', 'month'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-sm font-label text-label-md capitalize transition-colors ${
                  range === r
                    ? 'bg-matte-black text-champagne-gold font-semibold'
                    : 'bg-admin-bg border border-royal-border text-royal-text hover:border-antique-gold'
                }`}
              >
                {r === 'today' ? 'Today' : r === 'week' ? 'Last 7 Days' : 'This Month'}
              </button>
            ))}
            <Link
              href="/admin-services/ServicesManager.html"
              className="px-3 py-1.5 rounded-sm border border-royal-border bg-admin-bg font-label text-label-md hover:border-antique-gold"
            >
              Manage Services
            </Link>
            <Link
              href="/admin-pos/POSBilling.html"
              className="px-3.5 py-1.5 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-md font-semibold"
            >
              + New POS Bill
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-gutter-xl flex flex-col gap-6 lg:gap-gutter-xl">
          {error && (
            <div className="p-4 rounded-sm bg-danger-container text-on-danger-container font-body text-body-md">
              {error}
            </div>
          )}

          {loading && !data ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-32 rounded-md bg-light-surface-card border border-royal-border animate-pulse"
                />
              ))}
            </div>
          ) : data ? (
            <>
              {/* Row 1: KPI Cards */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-gutter-lg">
                <div className="bg-light-surface-card border border-royal-border rounded-md p-5 flex flex-col gap-1.5 shadow-sm">
                  <div className="flex items-center justify-between text-light-on-surface-variant">
                    <span className="font-label text-label-md">Studio Revenue</span>
                    <span className="material-symbols-outlined text-accent-text" aria-hidden="true">
                      payments
                    </span>
                  </div>
                  <p className="font-title text-headline-md text-royal-text tabular-nums">
                    {formatInr(data.kpis.totalRevenueInr)}
                  </p>
                  <span className="font-label text-label-sm text-on-success-container">
                    {data.kpis.invoicesCount} paid invoices
                  </span>
                </div>

                <Link
                  href="/admin-users/UsersDirectory.html"
                  className="bg-light-surface-card border border-royal-border hover:border-antique-gold rounded-md p-5 flex flex-col gap-1.5 shadow-sm transition-colors"
                >
                  <div className="flex items-center justify-between text-light-on-surface-variant">
                    <span className="font-label text-label-md">Total Users &amp; Clients</span>
                    <span className="material-symbols-outlined text-accent-text" aria-hidden="true">
                      group
                    </span>
                  </div>
                  <p className="font-title text-headline-md text-royal-text tabular-nums">
                    {data.kpis.totalUsersCount ?? data.kpis.customersCount}
                  </p>
                  <span className="font-label text-label-sm text-accent-text tabular-nums">
                    {data.kpis.customersCount} clients · {data.kpis.affiliatesCount ?? 0} affiliates →
                  </span>
                </Link>

                <div className="bg-light-surface-card border border-royal-border rounded-md p-5 flex flex-col gap-1.5 shadow-sm">
                  <div className="flex items-center justify-between text-light-on-surface-variant">
                    <span className="font-label text-label-md">Walk-in vs Online</span>
                    <span className="material-symbols-outlined text-accent-text" aria-hidden="true">
                      swap_horiz
                    </span>
                  </div>
                  <p className="font-title text-headline-md text-royal-text tabular-nums">
                    {data.kpis.walkInPct}% / {data.kpis.onlinePct}%
                  </p>
                  <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                    {data.kpis.walkInCount} Walk-in · {data.kpis.onlineCount} Online
                  </span>
                </div>

                <div className="bg-matte-black text-ivory-text border border-antique-gold/40 rounded-md p-5 flex flex-col gap-1.5 shadow-sm">
                  <div className="flex items-center justify-between text-champagne-gold">
                    <span className="font-label text-label-md">Avg Bill Value</span>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      receipt_long
                    </span>
                  </div>
                  <p className="font-title text-headline-md text-champagne-gold tabular-nums">
                    {formatInr(data.kpis.avgBillValue)}
                  </p>
                  <span className="font-label text-label-sm text-ivory-text/75">
                    Per completed studio checkout
                  </span>
                </div>
              </section>

              {/* Row 2: Lead Source & Peak Days */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-xl">
                <div className="lg:col-span-6 bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-gutter-lg shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-title text-title-lg text-royal-text">
                        Lead Source Breakdown
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Revenue contribution by acquisition channel
                      </p>
                    </div>
                    <span className="font-label text-label-sm text-accent-text font-semibold tabular-nums">
                      {formatInr(totalLeadAmount)} Total
                    </span>
                  </div>

                  <div className="flex flex-col gap-4">
                    {data.leadSources.map((src, idx) => {
                      const pct = Math.round((src.amountInr / totalLeadAmount) * 100);
                      const barColors = [
                        'bg-antique-gold',
                        'bg-matte-black',
                        'bg-rose-gold',
                      ];
                      return (
                        <div key={src.label}>
                          <div className="flex justify-between font-label text-label-sm mb-1.5">
                            <span className="text-royal-text">{src.label}</span>
                            <span className="text-royal-text tabular-nums font-semibold">
                              {formatInr(src.amountInr)} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-admin-bg border border-royal-border overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barColors[idx % barColors.length]}`}
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-6 bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-gutter-lg shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-title text-title-lg text-royal-text">
                        Peak Appointment Days
                      </h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Bookings &amp; walk-in distribution across the week
                      </p>
                    </div>
                    <span className="font-label text-label-sm text-accent-text font-semibold">
                      Weekly Flow
                    </span>
                  </div>

                  <div className="h-44 flex items-end justify-between gap-2 sm:gap-3 pt-4 border-b border-royal-border pb-2">
                    {data.peakDays.map((day) => {
                      const heightPct = Math.max(10, Math.round((day.count / maxPeakCount) * 100));
                      return (
                        <div key={day.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                          <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                            {day.count}
                          </span>
                          <div className="w-full max-w-[36px] bg-admin-bg rounded-t-sm flex items-end h-28 overflow-hidden">
                            <div
                              className="w-full bg-antique-gold hover:bg-champagne-gold transition-all rounded-t-sm"
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="font-label text-label-sm font-semibold text-royal-text">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Row 3: Staff Sales Leaderboard */}
              <section className="bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-gutter-md shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-title text-title-lg text-royal-text">
                      Stylist Revenue Leaderboard
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Live invoice &amp; booking attribution against monthly targets
                    </p>
                  </div>
                  <Link
                    href="/admin-staff/StaffSalesReport.html"
                    className="font-label text-label-md text-accent-text hover:underline"
                  >
                    Full Staff Report →
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="border-b border-royal-border font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                        <th className="py-3 pr-4">Stylist</th>
                        <th className="py-3 px-4">Specialty</th>
                        <th className="py-3 px-4">Services / Bills</th>
                        <th className="py-3 px-4">Revenue</th>
                        <th className="py-3 pl-4">Monthly Target</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-royal-border font-body text-body-md">
                      {data.staffSales.map((s) => (
                        <tr key={s.id}>
                          <td className="py-3.5 pr-4 font-semibold text-royal-text">{s.name}</td>
                          <td className="py-3.5 px-4 text-light-on-surface-variant">
                            {s.specialty || 'Senior Artist'}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums">{s.servicesDone}</td>
                          <td className="py-3.5 px-4 font-semibold tabular-nums text-royal-text">
                            {formatInr(s.revenueInr)}
                          </td>
                          <td className="py-3.5 pl-4">
                            <div className="flex items-center gap-2">
                              <div className="w-28 h-2 rounded-full bg-admin-bg border border-royal-border overflow-hidden">
                                <div
                                  className="h-full bg-antique-gold rounded-full"
                                  style={{ width: `${s.progressPct}%` }}
                                />
                              </div>
                              <span className="font-label text-label-sm tabular-nums text-light-on-surface-variant">
                                {s.progressPct}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
