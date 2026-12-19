'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';
import { formatInr } from '@/lib/format';

interface PackageRecord {
  id: string;
  name: string;
  description: string;
  regularPriceInr: number;
  packagePriceInr: number;
  validityDays: number;
  totalSittings: number;
  channel: 'WEBSITE' | 'AFFILIATE' | 'BOTH';
  affiliateCommissionType: 'PERCENTAGE' | 'FLAT';
  affiliateCommissionValue: number;
  badgeText: string | null;
  isFeatured?: boolean;
  isActive: boolean;
  items: Array<{ id: string; service: { id: string; name: string; priceInr: number } }>;
}

interface ServiceOption {
  id: string;
  name: string;
  priceInr: number;
  category: { name: string };
}

export default function PackageBuilderPage() {
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [packagePriceInr, setPackagePriceInr] = useState('18500');
  const [regularPriceOverride, setRegularPriceOverride] = useState('');
  const [validityDays, setValidityDays] = useState('90');
  const [totalSittings, setTotalSittings] = useState('3');
  const [channel, setChannel] = useState<'WEBSITE' | 'AFFILIATE' | 'BOTH'>('BOTH');
  const [commissionType, setCommissionType] = useState<'PERCENTAGE' | 'FLAT'>('PERCENTAGE');
  const [commissionValue, setCommissionValue] = useState('15');
  const [badgeText, setBadgeText] = useState('Signature Bridal');
  const [isFeatured, setIsFeatured] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/packages', { credentials: 'include' });
      const data = (await res.json()) as {
        packages?: PackageRecord[];
        services?: ServiceOption[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Unable to load packages.');
        return;
      }
      setPackages(data.packages || []);
      setServices(data.services || []);
    } catch {
      setError('Network error loading packages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setSelectedServiceIds([]);
    setPackagePriceInr('18500');
    setRegularPriceOverride('');
    setValidityDays('90');
    setTotalSittings('3');
    setChannel('BOTH');
    setCommissionType('PERCENTAGE');
    setCommissionValue('15');
    setBadgeText('Signature Bridal');
    setIsFeatured(false);
  }

  function startEdit(pkg: PackageRecord) {
    setEditingId(pkg.id);
    setName(pkg.name);
    setDescription(pkg.description);
    setSelectedServiceIds(pkg.items.map((i) => i.service.id));
    setPackagePriceInr(String(pkg.packagePriceInr));
    setRegularPriceOverride(String(pkg.regularPriceInr));
    setValidityDays(String(pkg.validityDays));
    setTotalSittings(String(pkg.totalSittings));
    setChannel(pkg.channel);
    setCommissionType(pkg.affiliateCommissionType);
    setCommissionValue(String(pkg.affiliateCommissionValue));
    setBadgeText(pkg.badgeText || '');
    setIsFeatured(Boolean(pkg.isFeatured));
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleService(id: string) {
    setRegularPriceOverride('');
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const autoRegularValue = selectedServiceIds.reduce((sum, id) => {
    const svc = services.find((s) => s.id === id);
    return sum + (svc?.priceInr || 0);
  }, 0);

  const regularPrice = Math.max(
    regularPriceOverride ? Number(regularPriceOverride) || 0 : autoRegularValue,
    Number(packagePriceInr) || 0
  );
  const savings = Math.max(0, regularPrice - (Number(packagePriceInr) || 0));

  async function handleSavePackage(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        name,
        description,
        regularPriceInr: regularPrice,
        packagePriceInr: Number(packagePriceInr) || 0,
        validityDays: Number(validityDays) || 90,
        totalSittings: Number(totalSittings) || 1,
        channel,
        affiliateCommissionType: commissionType,
        affiliateCommissionValue: Number(commissionValue) || 0,
        badgeText,
        isFeatured,
        serviceIds: selectedServiceIds,
      };
      const res = await fetch('/api/admin/packages', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to save package.');
        return;
      }
      setSuccess(
        editingId
          ? 'Package updated successfully.'
          : 'Package created and published to selected channel(s).'
      );
      resetForm();
      await loadData();
    } catch {
      setError('Network error saving package.');
    } finally {
      setSubmitting(false);
    }
  }

  async function togglePackageActive(pkg: PackageRecord) {
    const res = await fetch('/api/admin/packages', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
      credentials: 'include',
      body: JSON.stringify({ id: pkg.id, isActive: !pkg.isActive }),
    });
    if (res.ok) await loadData();
  }

  async function handleDeletePackage(id: string) {
    setError('');
    setSuccess('');
    const res = await fetch(`/api/admin/packages?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-Requested-With': 'fetch' },
      credentials: 'include',
    });
    const data = (await res.json()) as { error?: string; message?: string; archived?: boolean };
    setConfirmDeleteId(null);
    if (!res.ok) {
      setError(data.error || 'Unable to delete package.');
      return;
    }
    setSuccess(data.message || (data.archived ? 'Package deactivated.' : 'Package deleted.'));
    if (editingId === id) resetForm();
    await loadData();
  }

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="packages" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4">
          <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
            Channel &amp; Commission Suite · Full CRUD
          </span>
          <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
            Luxury Package Builder
          </h1>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-gutter-xl flex flex-col gap-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Builder / Edit Form */}
            <form
              onSubmit={handleSavePackage}
              className="lg:col-span-7 bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-royal-border pb-3">
                <h2 className="font-title text-title-lg text-royal-text">
                  {editingId ? 'Edit Package' : 'Create Multi-Sitting Package'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="font-label text-label-sm text-accent-text underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-sm bg-danger-container text-on-danger-container text-body-sm">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-3 rounded-sm bg-success-container text-on-success-container text-body-sm">
                  {success}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-label text-label-md font-semibold">Package Name *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Royal Bridal Countdown Series"
                    className="rounded-sm border border-royal-border bg-admin-bg px-3.5 py-2 font-body text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-label text-label-md font-semibold">Description</span>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Complete 6-week radiance preparation with HydraFacials, Keratin Hair Spa, and Luxury Nail Rituals."
                    className="rounded-sm border border-royal-border bg-admin-bg px-3.5 py-2 font-body text-body-md"
                  />
                </label>
              </div>

              {/* Included Services Multi-select */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-label text-label-md font-semibold">
                    Included Services (Multi-Select)
                  </span>
                  <span className="font-label text-label-sm text-accent-text font-semibold tabular-nums">
                    Auto Value: {formatInr(autoRegularValue)}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {services.map((svc) => {
                    const checked = selectedServiceIds.includes(svc.id);
                    return (
                      <label
                        key={svc.id}
                        className={`flex items-center justify-between p-2.5 rounded-sm border cursor-pointer ${
                          checked
                            ? 'border-antique-gold bg-admin-bg'
                            : 'border-royal-border bg-light-surface-card'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-body text-body-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleService(svc.id)}
                            className="rounded-sm text-antique-gold"
                          />
                          <span>{svc.name}</span>
                        </span>
                        <span className="font-label text-label-sm font-semibold tabular-nums">
                          {formatInr(svc.priceInr)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Pricing, Validity, Channel */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Package Price (₹) *</span>
                  <input
                    type="number"
                    min={100}
                    required
                    value={packagePriceInr}
                    onChange={(e) => setPackagePriceInr(e.target.value)}
                    className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Regular MRP (₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={regularPriceOverride}
                    onChange={(e) => setRegularPriceOverride(e.target.value)}
                    placeholder={String(regularPrice)}
                    className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Total Sittings</span>
                  <input
                    type="number"
                    min={1}
                    value={totalSittings}
                    onChange={(e) => setTotalSittings(e.target.value)}
                    className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Validity (Days)</span>
                  <input
                    type="number"
                    min={7}
                    value={validityDays}
                    onChange={(e) => setValidityDays(e.target.value)}
                    className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Display Channel</span>
                  <select
                    value={channel}
                    onChange={(e) =>
                      setChannel(e.target.value as 'WEBSITE' | 'AFFILIATE' | 'BOTH')
                    }
                    className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
                  >
                    <option value="BOTH">Website + Affiliate</option>
                    <option value="WEBSITE">Website Only</option>
                    <option value="AFFILIATE">Affiliate Exclusive</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Affiliate Commission</span>
                  <div className="flex gap-1.5">
                    <select
                      value={commissionType}
                      onChange={(e) => setCommissionType(e.target.value as 'PERCENTAGE' | 'FLAT')}
                      className="rounded-sm border border-royal-border bg-admin-bg px-2 py-2 font-body text-body-sm"
                    >
                      <option value="PERCENTAGE">%</option>
                      <option value="FLAT">₹</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={commissionValue}
                      onChange={(e) => setCommissionValue(e.target.value)}
                      className="w-full rounded-sm border border-royal-border bg-admin-bg px-2.5 py-2 font-body text-body-sm tabular-nums"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Badge Label</span>
                  <input
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="Most Popular"
                    className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
                  />
                </label>
              </div>

              <label className="inline-flex items-center gap-2 font-label text-label-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>Feature this package at the top of the website</span>
              </label>

              <div className="flex gap-3">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-5 py-3 rounded-sm border border-royal-border font-label text-label-md cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-lg font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Saving Package...'
                    : editingId
                      ? 'Save Package Changes'
                      : 'Publish Luxury Package'}
                </button>
              </div>
            </form>

            {/* Live Preview Card */}
            <aside className="lg:col-span-5 flex flex-col gap-3">
              <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
                Live Client Card Preview
              </span>
              <div className="bg-matte-black text-ivory-text border border-antique-gold/50 rounded-md p-6 flex flex-col gap-4 shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-champagne-gold/20 text-champagne-gold font-label text-label-sm">
                    {badgeText || `${totalSittings} Sittings`}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-light-surface-card/10 text-ivory-text font-label text-label-sm">
                    {channel}
                  </span>
                </div>
                <h3 className="font-royal text-headline-sm text-champagne-gold">
                  {name || 'Royal Bridal Countdown Series'}
                </h3>
                <p className="font-body text-body-sm text-ivory-text/80">
                  {description ||
                    'Complete pre-bridal radiance preparation curated by Bhoomika Sharma.'}
                </p>
                <div className="flex items-baseline gap-3 pt-3 border-t border-antique-gold/25 tabular-nums">
                  <span className="font-title text-headline-md text-ivory-text">
                    {formatInr(Number(packagePriceInr) || 0)}
                  </span>
                  {savings > 0 && (
                    <span className="font-body text-body-sm text-ivory-text/60 line-through">
                      {formatInr(regularPrice)}
                    </span>
                  )}
                  {savings > 0 && (
                    <span className="ml-auto font-label text-label-sm text-champagne-gold">
                      Save {formatInr(savings)}
                    </span>
                  )}
                </div>
                <div className="font-label text-label-sm text-ivory-text/75">
                  {totalSittings} Sittings · {validityDays} Days Validity · Partner Reward:{' '}
                  {commissionType === 'PERCENTAGE'
                    ? `${commissionValue}%`
                    : formatInr(Number(commissionValue) || 0)}
                </div>
              </div>
            </aside>
          </div>

          {/* Existing Packages Table with Full CRUD Actions */}
          <section className="bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-4 shadow-sm">
            <h2 className="font-title text-title-lg text-royal-text">
              Published Packages ({packages.length})
            </h2>

            {loading ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                Loading packages...
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="border-b border-royal-border font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                      <th className="py-3 pr-4">Package</th>
                      <th className="py-3 px-3">Channel</th>
                      <th className="py-3 px-3">Price</th>
                      <th className="py-3 px-3">Sittings</th>
                      <th className="py-3 px-3">Affiliate Reward</th>
                      <th className="py-3 px-3 text-center">Active</th>
                      <th className="py-3 pl-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-royal-border font-body text-body-sm">
                    {packages.map((pkg) => (
                      <tr key={pkg.id} className={!pkg.isActive ? 'opacity-60' : ''}>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-royal-text">{pkg.name}</p>
                          <p className="text-light-on-surface-variant text-label-sm line-clamp-1">
                            {pkg.items.map((i) => i.service.name).join(' · ') || pkg.description}
                          </p>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-admin-bg border border-royal-border font-label text-label-sm">
                            {pkg.channel}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-semibold tabular-nums">
                          {formatInr(pkg.packagePriceInr)}
                        </td>
                        <td className="py-3.5 px-3 tabular-nums">
                          {pkg.totalSittings} ({pkg.validityDays}d)
                        </td>
                        <td className="py-3.5 px-3 tabular-nums">
                          {pkg.affiliateCommissionType === 'PERCENTAGE'
                            ? `${pkg.affiliateCommissionValue}%`
                            : formatInr(pkg.affiliateCommissionValue)}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={pkg.isActive}
                            aria-label={`Toggle ${pkg.name}`}
                            onChange={() => togglePackageActive(pkg)}
                            className="rounded-sm text-antique-gold"
                          />
                        </td>
                        <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(pkg)}
                              className="px-3 py-1 rounded-sm border border-royal-border hover:border-antique-gold font-label text-label-sm cursor-pointer"
                            >
                              Edit
                            </button>
                            {confirmDeleteId === pkg.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePackage(pkg.id)}
                                  className="px-2.5 py-1 rounded-sm bg-danger text-on-danger font-label text-label-sm cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded-sm border border-royal-border font-label text-label-sm cursor-pointer"
                                >
                                  No
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(pkg.id)}
                                className="px-3 py-1 rounded-sm border border-danger/30 text-danger hover:bg-danger-container font-label text-label-sm cursor-pointer"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
