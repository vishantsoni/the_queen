'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';
import { formatInr } from '@/lib/format';

interface SiteSettingsData {
  studioName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  phone: string;
  email: string;
  address: string;
  hours: string;
  whatsappNumber: string;
  isGstEnabled: boolean;
  gstNumber: string | null;
  gstPercent: number;
  announcementText: string;
}

interface CategoryItem {
  id: string;
  name: string;
}

interface ServiceItem {
  id: string;
  name: string;
  priceInr: number;
  durationMinutes: number;
  isActive: boolean;
  category: { name: string };
}

interface ReviewItem {
  id: string;
  authorName: string;
  serviceName: string;
  rating: number;
  comment: string;
  isApproved: boolean;
  isFeatured: boolean;
}

export default function WebsiteCMSPage() {
  const [settings, setSettings] = useState<SiteSettingsData | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newSvcCat, setNewSvcCat] = useState('');
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState('2500');
  const [newSvcDuration, setNewSvcDuration] = useState('60');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadCMS = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/cms', { credentials: 'include' });
      const data = (await res.json()) as {
        settings?: SiteSettingsData;
        categories?: CategoryItem[];
        services?: ServiceItem[];
        reviews?: ReviewItem[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Only Super Admin can access Website CMS.');
        return;
      }
      setSettings(data.settings || null);
      setCategories(data.categories || []);
      setServices(data.services || []);
      setReviews(data.reviews || []);
      if (data.categories && data.categories.length > 0 && !newSvcCat) {
        setNewSvcCat(data.categories[0].id);
      }
    } catch {
      setError('Network error loading CMS data.');
    } finally {
      setLoading(false);
    }
  }, [newSvcCat]);

  useEffect(() => {
    loadCMS();
  }, [loadCMS]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ settings }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to save CMS settings.');
        return;
      }
      setNotice('Brand, GST billing mode, and homepage content saved.');
    } catch {
      setError('Network error saving settings.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          categoryId: newSvcCat,
          name: newSvcName,
          priceInr: Number(newSvcPrice) || 1500,
          durationMinutes: Number(newSvcDuration) || 60,
        }),
      });
      if (res.ok) {
        setNewSvcName('');
        setNotice('New service added to rate card & POS.');
        await loadCMS();
      }
    } catch {
      setError('Unable to add service.');
    }
  }

  async function toggleService(svc: ServiceItem) {
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ action: 'updateService', serviceId: svc.id, isActive: !svc.isActive }),
    });
    await loadCMS();
  }

  async function updateReview(rev: ReviewItem, patch: { isApproved?: boolean; isFeatured?: boolean }) {
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ action: 'updateReview', reviewId: rev.id, ...patch }),
    });
    await loadCMS();
  }

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="cms" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4">
          <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
            Super Admin Control
          </span>
          <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
            Website CMS, GST Billing Toggle &amp; Catalog
          </h1>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-gutter-xl flex flex-col gap-8">
          {error && (
            <div className="p-3.5 rounded-sm bg-danger-container text-on-danger-container text-body-sm">
              {error}
            </div>
          )}
          {notice && (
            <div className="p-3.5 rounded-sm bg-success-container text-on-success-container text-body-sm">
              {notice}
            </div>
          )}

          {loading || !settings ? (
            <div className="p-8 bg-light-surface-card border border-royal-border rounded-md">
              {loading ? 'Loading Super Admin CMS...' : 'Unable to load settings.'}
            </div>
          ) : (
            <>
              <form
                onSubmit={handleSaveSettings}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                {/* Left 7 cols: Brand Identity & Copy */}
                <section className="lg:col-span-7 bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-5 shadow-sm">
                  <h2 className="font-title text-title-lg text-royal-text border-b border-royal-border pb-3">
                    Brand Identity &amp; Homepage Content
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-sm bg-admin-bg border border-royal-border flex items-center gap-3">
                      <img
                        src="/admin-cms/images/image_1.png"
                        alt="Light brand logo"
                        className="h-12 w-12 object-contain rounded-sm bg-light-surface-card p-1 border border-royal-border"
                      />
                      <div>
                        <p className="font-label text-label-md font-semibold">Light Brand Logo</p>
                        <p className="font-body text-label-sm text-light-on-surface-variant">
                          Active on public site
                        </p>
                      </div>
                    </div>
                    <div className="p-4 rounded-sm bg-matte-black text-ivory-text border border-antique-gold/40 flex items-center gap-3">
                      <img
                        src="/admin-cms/images/image_2.png"
                        alt="Dark obsidian logo"
                        className="h-12 w-12 object-contain rounded-sm p-1 border border-antique-gold/40"
                      />
                      <div>
                        <p className="font-label text-label-md font-semibold text-champagne-gold">
                          Dark Obsidian Logo
                        </p>
                        <p className="font-body text-label-sm text-ivory-text/75">
                          Active in Admin &amp; Invoices
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1 sm:col-span-2">
                      <span className="font-label text-label-sm font-semibold">Hero Headline</span>
                      <input
                        type="text"
                        value={settings.heroTitle}
                        onChange={(e) =>
                          setSettings({ ...settings, heroTitle: e.target.value })
                        }
                        className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                      />
                    </label>
                    <label className="flex flex-col gap-1 sm:col-span-2">
                      <span className="font-label text-label-sm font-semibold">Hero Subtitle</span>
                      <textarea
                        rows={2}
                        value={settings.heroSubtitle}
                        onChange={(e) =>
                          setSettings({ ...settings, heroSubtitle: e.target.value })
                        }
                        className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                      />
                    </label>
                    <label className="flex flex-col gap-1 sm:col-span-2">
                      <span className="font-label text-label-sm font-semibold">
                        Top Announcement Badge
                      </span>
                      <input
                        type="text"
                        value={settings.announcementText}
                        onChange={(e) =>
                          setSettings({ ...settings, announcementText: e.target.value })
                        }
                        className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm font-semibold">Salon Phone</span>
                      <input
                        type="tel"
                        value={settings.phone}
                        onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                        className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm font-semibold">WhatsApp Number</span>
                      <input
                        type="text"
                        value={settings.whatsappNumber}
                        onChange={(e) =>
                          setSettings({ ...settings, whatsappNumber: e.target.value })
                        }
                        className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                      />
                    </label>
                    <label className="flex flex-col gap-1 sm:col-span-2">
                      <span className="font-label text-label-sm font-semibold">Studio Address</span>
                      <input
                        type="text"
                        value={settings.address}
                        onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                        className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                      />
                    </label>
                    <label className="flex flex-col gap-1 sm:col-span-2">
                      <span className="font-label text-label-sm font-semibold">Studio Hours</span>
                      <input
                        type="text"
                        value={settings.hours}
                        onChange={(e) => setSettings({ ...settings, hours: e.target.value })}
                        className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                      />
                    </label>
                  </div>
                </section>

                {/* Right 5 cols: GST Billing Configuration */}
                <section className="lg:col-span-5 bg-matte-black text-ivory-text border border-antique-gold/50 rounded-md p-5 sm:p-gutter-xl flex flex-col gap-5 shadow-md">
                  <div className="border-b border-antique-gold/25 pb-3">
                    <span className="font-label text-label-sm uppercase tracking-wider text-champagne-gold">
                      Tax &amp; Billing Compliance
                    </span>
                    <h2 className="font-royal text-title-lg text-ivory-text mt-1">
                      GST / Non-GST Billing Mode
                    </h2>
                  </div>

                  <label className="flex items-center justify-between gap-3 p-4 rounded-sm bg-light-surface-card/10 border border-antique-gold/30 cursor-pointer">
                    <div>
                      <p className="font-label text-label-md font-semibold text-champagne-gold">
                        Enable GST Tax Billing
                      </p>
                      <p className="font-body text-body-sm text-ivory-text/75">
                        When OFF, POS generates Non-GST Bills of Supply
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.isGstEnabled}
                      onChange={(e) =>
                        setSettings({ ...settings, isGstEnabled: e.target.checked })
                      }
                      className="h-5 w-5 rounded-sm text-antique-gold"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-champagne-gold">
                      Studio GSTIN (Optional)
                    </span>
                    <input
                      type="text"
                      value={settings.gstNumber || ''}
                      onChange={(e) =>
                        setSettings({ ...settings, gstNumber: e.target.value.toUpperCase() })
                      }
                      placeholder="27AABCU9603R1ZM"
                      className="rounded-sm border border-antique-gold/40 bg-royal-text px-3 py-2 text-body-sm text-ivory-text uppercase"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-champagne-gold">
                      GST Rate (%)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={28}
                      value={settings.gstPercent}
                      onChange={(e) =>
                        setSettings({ ...settings, gstPercent: Number(e.target.value) || 18 })
                      }
                      className="rounded-sm border border-antique-gold/40 bg-royal-text px-3 py-2 text-body-sm text-ivory-text tabular-nums"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-3 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-lg font-semibold shadow-sm disabled:opacity-60"
                  >
                    {saving ? 'Saving Settings...' : 'Save Studio & Billing Settings'}
                  </button>
                </section>
              </form>

              {/* Services Rate Card Manager */}
              <section className="bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-title text-title-lg text-royal-text">
                    Services Rate Card Manager ({services.length})
                  </h2>
                  <a
                    href="/admin-services/ServicesManager.html"
                    className="px-3.5 py-1.5 rounded-sm bg-matte-black text-champagne-gold font-label text-label-sm font-semibold"
                  >
                    Open Full Services &amp; Categories CRUD →
                  </a>
                </div>

                <form
                  onSubmit={handleAddService}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end bg-admin-bg p-4 rounded-sm border border-royal-border"
                >
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm font-semibold">Category</span>
                    <select
                      value={newSvcCat}
                      onChange={(e) => setNewSvcCat(e.target.value)}
                      className="rounded-sm border border-royal-border bg-light-surface-card px-2.5 py-2 text-body-sm"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 lg:col-span-2">
                    <span className="font-label text-label-sm font-semibold">Service Name *</span>
                    <input
                      type="text"
                      required
                      value={newSvcName}
                      onChange={(e) => setNewSvcName(e.target.value)}
                      placeholder="Moroccan Oil Gloss Spa"
                      className="rounded-sm border border-royal-border bg-light-surface-card px-3 py-2 text-body-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm font-semibold">Price ₹ / Mins</span>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={100}
                        value={newSvcPrice}
                        onChange={(e) => setNewSvcPrice(e.target.value)}
                        className="w-1/2 rounded-sm border border-royal-border bg-light-surface-card px-2 py-2 text-body-sm tabular-nums"
                      />
                      <input
                        type="number"
                        min={15}
                        value={newSvcDuration}
                        onChange={(e) => setNewSvcDuration(e.target.value)}
                        className="w-1/2 rounded-sm border border-royal-border bg-light-surface-card px-2 py-2 text-body-sm tabular-nums"
                      />
                    </div>
                  </label>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-sm bg-matte-black text-champagne-gold font-label text-label-md font-semibold"
                  >
                    + Add Service
                  </button>
                </form>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="border-b border-royal-border font-label text-label-sm uppercase text-light-on-surface-variant">
                        <th className="py-2.5 pr-4">Service</th>
                        <th className="py-2.5 px-4">Category</th>
                        <th className="py-2.5 px-4">Duration</th>
                        <th className="py-2.5 px-4">Price</th>
                        <th className="py-2.5 pl-4 text-right">Visible</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-royal-border font-body text-body-sm">
                      {services.map((svc) => (
                        <tr key={svc.id}>
                          <td className="py-3 pr-4 font-semibold text-royal-text">{svc.name}</td>
                          <td className="py-3 px-4 text-light-on-surface-variant">
                            {svc.category.name}
                          </td>
                          <td className="py-3 px-4 tabular-nums">{svc.durationMinutes} min</td>
                          <td className="py-3 px-4 font-semibold tabular-nums">
                            {formatInr(svc.priceInr)}
                          </td>
                          <td className="py-3 pl-4 text-right">
                            <input
                              type="checkbox"
                              checked={svc.isActive}
                              aria-label={`Toggle ${svc.name}`}
                              onChange={() => toggleService(svc)}
                              className="rounded-sm text-antique-gold"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Review Moderation */}
              <section className="bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-4 shadow-sm">
                <h2 className="font-title text-title-lg text-royal-text">
                  Client Review Moderation ({reviews.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-sm bg-admin-bg border border-royal-border flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-title text-title-md text-royal-text">
                            {rev.authorName}
                          </span>
                          <span className="font-label text-label-sm text-accent-text">
                            {rev.rating} / 5 · {rev.serviceName}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                          “{rev.comment}”
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateReview(rev, { isApproved: !rev.isApproved })}
                          className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                            rev.isApproved
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          {rev.isApproved ? 'Published' : 'Approve Review'}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateReview(rev, { isFeatured: !rev.isFeatured })}
                          className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                            rev.isFeatured
                              ? 'bg-matte-black text-champagne-gold'
                              : 'border border-royal-border text-royal-text'
                          }`}
                        >
                          {rev.isFeatured ? 'Featured on Home' : 'Feature on Home'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
