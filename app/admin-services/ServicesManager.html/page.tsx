'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';
import { formatDuration, formatInr } from '@/lib/format';

interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { services: number };
}

interface ServiceRecord {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceInr: number;
  isFeatured: boolean;
  isActive: boolean;
  category: { id: string; name: string; slug: string };
  _count: { appointments: number; packageItems: number; queueEntries: number };
}

export default function ServicesManagerPage() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [activeTab, setActiveTab] = useState<'services' | 'categories'>('services');
  const [filterCat, setFilterCat] = useState('all');
  const [search, setSearch] = useState('');

  // Service Form State (Create / Edit)
  const [editingSvcId, setEditingSvcId] = useState<string | null>(null);
  const [svcCategoryId, setSvcCategoryId] = useState('');
  const [svcName, setSvcName] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcDuration, setSvcDuration] = useState('60');
  const [svcPrice, setSvcPrice] = useState('2500');
  const [svcFeatured, setSvcFeatured] = useState(false);
  const [svcActive, setSvcActive] = useState(true);
  const [savingSvc, setSavingSvc] = useState(false);

  // Category Form State (Create / Edit)
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSortOrder, setCatSortOrder] = useState('1');
  const [savingCat, setSavingCat] = useState(false);

  // Confirm delete states (inline, no window.confirm)
  const [confirmDeleteSvcId, setConfirmDeleteSvcId] = useState<string | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/services', { credentials: 'include' });
      const data = (await res.json()) as {
        categories?: CategoryRecord[];
        services?: ServiceRecord[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Unable to load services catalog.');
        return;
      }
      setCategories(data.categories || []);
      setServices(data.services || []);
      if (data.categories && data.categories.length > 0 && !svcCategoryId) {
        setSvcCategoryId(data.categories[0].id);
      }
    } catch {
      setError('Network error loading services catalog.');
    } finally {
      setLoading(false);
    }
  }, [svcCategoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function resetServiceForm() {
    setEditingSvcId(null);
    setSvcName('');
    setSvcDesc('');
    setSvcDuration('60');
    setSvcPrice('2500');
    setSvcFeatured(false);
    setSvcActive(true);
    if (categories[0]) setSvcCategoryId(categories[0].id);
  }

  function startEditService(svc: ServiceRecord) {
    setActiveTab('services');
    setEditingSvcId(svc.id);
    setSvcCategoryId(svc.categoryId);
    setSvcName(svc.name);
    setSvcDesc(svc.description || '');
    setSvcDuration(String(svc.durationMinutes));
    setSvcPrice(String(svc.priceInr));
    setSvcFeatured(svc.isFeatured);
    setSvcActive(svc.isActive);
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSavingSvc(true);
    try {
      const payload = {
        ...(editingSvcId ? { id: editingSvcId } : {}),
        categoryId: svcCategoryId,
        name: svcName,
        description: svcDesc,
        durationMinutes: Number(svcDuration) || 60,
        priceInr: Number(svcPrice) || 0,
        isFeatured: svcFeatured,
        isActive: svcActive,
      };
      const res = await fetch('/api/admin/services', {
        method: editingSvcId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to save service.');
        return;
      }
      setNotice(
        editingSvcId
          ? 'Service updated across Rate Card, Booking & POS.'
          : 'New service added to Rate Card, Booking & POS.'
      );
      resetServiceForm();
      await loadData();
    } catch {
      setError('Network error saving service.');
    } finally {
      setSavingSvc(false);
    }
  }

  async function toggleServiceField(svc: ServiceRecord, field: 'isActive' | 'isFeatured') {
    setError('');
    const res = await fetch('/api/admin/services', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
      credentials: 'include',
      body: JSON.stringify({ id: svc.id, [field]: !svc[field] }),
    });
    if (res.ok) {
      await loadData();
    } else {
      const d = (await res.json()) as { error?: string };
      setError(d.error || 'Unable to update service.');
    }
  }

  async function handleDeleteService(id: string) {
    setError('');
    setNotice('');
    const res = await fetch(`/api/admin/services?id=${encodeURIComponent(id)}&entity=service`, {
      method: 'DELETE',
      headers: { 'X-Requested-With': 'fetch' },
      credentials: 'include',
    });
    const data = (await res.json()) as { error?: string; message?: string; archived?: boolean };
    setConfirmDeleteSvcId(null);
    if (!res.ok) {
      setError(data.error || 'Unable to delete service.');
      return;
    }
    setNotice(data.message || (data.archived ? 'Service archived.' : 'Service deleted.'));
    if (editingSvcId === id) resetServiceForm();
    await loadData();
  }

  function resetCategoryForm() {
    setEditingCatId(null);
    setCatName('');
    setCatDesc('');
    setCatSortOrder(String(categories.length + 1));
  }

  function startEditCategory(cat: CategoryRecord) {
    setEditingCatId(cat.id);
    setCatName(cat.name);
    setCatDesc(cat.description || '');
    setCatSortOrder(String(cat.sortOrder));
    setError('');
    setNotice('');
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSavingCat(true);
    try {
      const res = await fetch('/api/admin/services', {
        method: editingCatId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
        credentials: 'include',
        body: JSON.stringify({
          entity: 'category',
          ...(editingCatId ? { id: editingCatId } : {}),
          name: catName,
          description: catDesc,
          sortOrder: Number(catSortOrder) || 0,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to save category.');
        return;
      }
      setNotice(editingCatId ? 'Category updated.' : 'Category created.');
      resetCategoryForm();
      await loadData();
    } catch {
      setError('Network error saving category.');
    } finally {
      setSavingCat(false);
    }
  }

  async function handleDeleteCategory(id: string) {
    setError('');
    setNotice('');
    const res = await fetch(`/api/admin/services?id=${encodeURIComponent(id)}&entity=category`, {
      method: 'DELETE',
      headers: { 'X-Requested-With': 'fetch' },
      credentials: 'include',
    });
    const data = (await res.json()) as { error?: string };
    setConfirmDeleteCatId(null);
    if (!res.ok) {
      setError(data.error || 'Unable to delete category.');
      return;
    }
    setNotice('Category deleted.');
    if (editingCatId === id) resetCategoryForm();
    await loadData();
  }

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      const catOk = filterCat === 'all' || s.categoryId === filterCat;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q) ||
        s.category.name.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [services, filterCat, search]);

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="services" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
              Super Admin Catalog Control
            </span>
            <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
              Services &amp; Categories Manager
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('services')}
              className={`px-4 py-2 rounded-sm font-label text-label-md font-semibold cursor-pointer ${
                activeTab === 'services'
                  ? 'bg-matte-black text-champagne-gold'
                  : 'bg-admin-bg border border-royal-border text-royal-text'
              }`}
            >
              Services ({services.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`px-4 py-2 rounded-sm font-label text-label-md font-semibold cursor-pointer ${
                activeTab === 'categories'
                  ? 'bg-matte-black text-champagne-gold'
                  : 'bg-admin-bg border border-royal-border text-royal-text'
              }`}
            >
              Categories ({categories.length})
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-gutter-xl flex flex-col gap-6">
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

          {activeTab === 'services' ? (
            <>
              {/* Create / Edit Service Form */}
              <form
                onSubmit={handleSaveService}
                className="bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-royal-border pb-3">
                  <h2 className="font-title text-title-lg text-royal-text">
                    {editingSvcId ? 'Edit Service' : 'Add New Service'}
                  </h2>
                  {editingSvcId && (
                    <button
                      type="button"
                      onClick={resetServiceForm}
                      className="font-label text-label-sm text-accent-text underline cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm font-semibold">Category *</span>
                    <select
                      required
                      value={svcCategoryId}
                      onChange={(e) => setSvcCategoryId(e.target.value)}
                      className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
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
                      value={svcName}
                      onChange={(e) => setSvcName(e.target.value)}
                      placeholder="Bridal Airbrush Couture Makeup"
                      className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm font-semibold">Price (₹) *</span>
                      <input
                        type="number"
                        min={1}
                        required
                        value={svcPrice}
                        onChange={(e) => setSvcPrice(e.target.value)}
                        className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm tabular-nums"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm font-semibold">Duration (min)</span>
                      <input
                        type="number"
                        min={10}
                        required
                        value={svcDuration}
                        onChange={(e) => setSvcDuration(e.target.value)}
                        className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm tabular-nums"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
                    <span className="font-label text-label-sm font-semibold">Description</span>
                    <input
                      type="text"
                      value={svcDesc}
                      onChange={(e) => setSvcDesc(e.target.value)}
                      placeholder="Custom HD airbrush finish, luxury lash styling, draping & editorial hair."
                      className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                    />
                  </label>

                  <div className="flex items-center gap-4 pt-5">
                    <label className="inline-flex items-center gap-2 font-label text-label-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={svcActive}
                        onChange={(e) => setSvcActive(e.target.checked)}
                      />
                      <span>Visible</span>
                    </label>
                    <label className="inline-flex items-center gap-2 font-label text-label-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={svcFeatured}
                        onChange={(e) => setSvcFeatured(e.target.checked)}
                      />
                      <span>Featured</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  {editingSvcId && (
                    <button
                      type="button"
                      onClick={resetServiceForm}
                      className="px-4 py-2.5 rounded-sm border border-royal-border font-label text-label-md cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={savingSvc}
                    className="px-6 py-2.5 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-md font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {savingSvc
                      ? 'Saving...'
                      : editingSvcId
                        ? 'Save Service Changes'
                        : '+ Create Service'}
                  </button>
                </div>
              </form>

              {/* Services List & Filters */}
              <section className="bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFilterCat('all')}
                      className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                        filterCat === 'all'
                          ? 'bg-matte-black text-champagne-gold'
                          : 'bg-admin-bg border border-royal-border text-royal-text'
                      }`}
                    >
                      All ({services.length})
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFilterCat(cat.id)}
                        className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                          filterCat === cat.id
                            ? 'bg-matte-black text-champagne-gold'
                            : 'bg-admin-bg border border-royal-border text-royal-text'
                        }`}
                      >
                        {cat.name} ({cat._count.services})
                      </button>
                    ))}
                  </div>
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search service..."
                    className="w-full sm:w-64 rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                  />
                </div>

                {loading ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant py-6 text-center">
                    Loading services...
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[760px]">
                      <thead>
                        <tr className="border-b border-royal-border font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                          <th className="py-3 pr-4">Service</th>
                          <th className="py-3 px-3">Category</th>
                          <th className="py-3 px-3">Duration</th>
                          <th className="py-3 px-3">Price</th>
                          <th className="py-3 px-3 text-center">Status</th>
                          <th className="py-3 pl-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-royal-border font-body text-body-sm">
                        {filteredServices.map((svc) => (
                          <tr key={svc.id} className={!svc.isActive ? 'opacity-60' : ''}>
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-royal-text flex items-center gap-1.5">
                                <span>{svc.name}</span>
                                {svc.isFeatured && (
                                  <span className="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-[11px]">
                                    Featured
                                  </span>
                                )}
                              </p>
                              {svc.description && (
                                <p className="text-label-sm text-light-on-surface-variant line-clamp-1">
                                  {svc.description}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-3">{svc.category.name}</td>
                            <td className="py-3 px-3 tabular-nums">
                              {formatDuration(svc.durationMinutes)}
                            </td>
                            <td className="py-3 px-3 font-semibold tabular-nums">
                              {formatInr(svc.priceInr)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => toggleServiceField(svc, 'isActive')}
                                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm cursor-pointer ${
                                  svc.isActive
                                    ? 'bg-success-container text-on-success-container'
                                    : 'bg-warning-container text-on-warning-container'
                                }`}
                              >
                                {svc.isActive ? 'Active' : 'Hidden'}
                              </button>
                            </td>
                            <td className="py-3 pl-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditService(svc)}
                                  className="px-3 py-1 rounded-sm border border-royal-border hover:border-antique-gold font-label text-label-sm cursor-pointer"
                                >
                                  Edit
                                </button>
                                {confirmDeleteSvcId === svc.id ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteService(svc.id)}
                                      className="px-2.5 py-1 rounded-sm bg-danger text-on-danger font-label text-label-sm cursor-pointer"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteSvcId(null)}
                                      className="px-2 py-1 rounded-sm border border-royal-border font-label text-label-sm cursor-pointer"
                                    >
                                      No
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSvcId(svc.id)}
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
            </>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveCategory}
                className="lg:col-span-5 bg-light-surface-card border border-royal-border rounded-md p-5 flex flex-col gap-4 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-royal-border pb-3">
                  <h2 className="font-title text-title-lg text-royal-text">
                    {editingCatId ? 'Edit Category' : 'Add Service Category'}
                  </h2>
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={resetCategoryForm}
                      className="font-label text-label-sm text-accent-text underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Category Name *</span>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Bridal & Couture"
                    className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Description</span>
                  <textarea
                    rows={2}
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Signature HD & Airbrush bridal artistry..."
                    className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Display Order</span>
                  <input
                    type="number"
                    min={0}
                    value={catSortOrder}
                    onChange={(e) => setCatSortOrder(e.target.value)}
                    className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm tabular-nums"
                  />
                </label>

                <button
                  type="submit"
                  disabled={savingCat}
                  className="w-full py-2.5 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-md font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingCat
                    ? 'Saving...'
                    : editingCatId
                      ? 'Save Category'
                      : '+ Add Category'}
                </button>
              </form>

              <section className="lg:col-span-7 bg-light-surface-card border border-royal-border rounded-md p-5 flex flex-col gap-3 shadow-sm">
                <h2 className="font-title text-title-lg text-royal-text">
                  Active Categories ({categories.length})
                </h2>
                <div className="flex flex-col gap-3">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="p-4 rounded-sm bg-admin-bg border border-royal-border flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-title text-title-md text-royal-text">
                          {cat.name}{' '}
                          <span className="ml-2 font-label text-label-sm text-accent-text">
                            {cat._count.services} services · Order #{cat.sortOrder}
                          </span>
                        </p>
                        {cat.description && (
                          <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                            {cat.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditCategory(cat)}
                          className="px-3 py-1 rounded-sm border border-royal-border bg-light-surface-card font-label text-label-sm cursor-pointer"
                        >
                          Edit
                        </button>
                        {confirmDeleteCatId === cat.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat.id)}
                              className="px-2.5 py-1 rounded-sm bg-danger text-on-danger font-label text-label-sm cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(null)}
                              className="px-2 py-1 rounded-sm border border-royal-border font-label text-label-sm cursor-pointer"
                            >
                              No
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCatId(cat.id)}
                            className="px-3 py-1 rounded-sm border border-danger/30 text-danger hover:bg-danger-container font-label text-label-sm cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
