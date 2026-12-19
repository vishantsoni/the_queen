'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AdminSidebar from '@/components/AdminSidebar';
import { formatDuration, formatInr } from '@/lib/format';

interface PosService {
  id: string;
  name: string;
  durationMinutes: number;
  priceInr: number;
  category: { name: string };
}

interface PosPackage {
  id: string;
  name: string;
  packagePriceInr: number;
  totalSittings: number;
}

interface StylistOption {
  id: string;
  name: string;
  specialty: string | null;
}

interface AffiliateOption {
  id: string;
  referralCode: string;
  commissionRate: number;
  user: { id: string; name: string; phone: string };
}

interface SiteSettingInfo {
  isGstEnabled: boolean;
  gstPercent: number;
  gstNumber: string | null;
}

interface CartItem {
  key: string;
  description: string;
  quantity: number;
  unitPriceInr: number;
  stylistId: string;
}

interface MatchedCustomer {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  role: string;
  totalSpentInr: number;
  invoicesCount: number;
  appointmentsCount: number;
  activePackages: number;
  recentInvoices: Array<{
    id: string;
    invoiceNumber: string;
    totalInr: number;
    createdAt: string;
  }>;
}

function POSBillingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillPhone = (searchParams.get('phone') || '').replace(/\D/g, '').slice(0, 10);

  const [services, setServices] = useState<PosService[]>([]);
  const [packages, setPackages] = useState<PosPackage[]>([]);
  const [stylists, setStylists] = useState<StylistOption[]>([]);
  const [affiliates, setAffiliates] = useState<AffiliateOption[]>([]);
  const [settings, setSettings] = useState<SiteSettingInfo | null>(null);

  const [tab, setTab] = useState<'services' | 'packages'>('services');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);

  const [customerPhone, setCustomerPhone] = useState(prefillPhone);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [lookupStatus, setLookupStatus] = useState<'idle' | 'loading' | 'found' | 'new'>('idle');
  const [matchedCustomer, setMatchedCustomer] = useState<MatchedCustomer | null>(null);
  const [creatingClient, setCreatingClient] = useState(false);

  const [defaultStylistId, setDefaultStylistId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CASH' | 'CARD' | 'SPLIT'>('UPI');
  const [couponCode, setCouponCode] = useState('');
  const [hasReferral, setHasReferral] = useState(false);
  const [affiliateCode, setAffiliateCode] = useState('');
  const [manualDiscountInr, setManualDiscountInr] = useState('0');
  const [couponSavingsInr, setCouponSavingsInr] = useState(0);
  const [couponMessage, setCouponMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');

  const loadCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/pos', { credentials: 'include' });
      const data = (await res.json()) as {
        services?: PosService[];
        packages?: PosPackage[];
        stylists?: StylistOption[];
        affiliates?: AffiliateOption[];
        settings?: SiteSettingInfo;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Unable to load POS catalog.');
        return;
      }
      setServices(data.services || []);
      setPackages(data.packages || []);
      setStylists(data.stylists || []);
      setAffiliates(data.affiliates || []);
      setSettings(data.settings || null);
      if (data.stylists && data.stylists.length > 0) {
        setDefaultStylistId((curr) => curr || data.stylists![0].id);
      }
    } catch {
      setError('Network error loading POS catalog.');
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const lookupCustomerByPhone = useCallback(async (rawPhone: string) => {
    const clean = rawPhone.replace(/\D/g, '').slice(-10);
    if (clean.length !== 10) {
      setLookupStatus('idle');
      setMatchedCustomer(null);
      return;
    }
    setLookupStatus('loading');
    setInfoNotice('');
    try {
      const res = await fetch(`/api/admin/pos/customer?phone=${encodeURIComponent(clean)}`, {
        credentials: 'include',
      });
      const data = (await res.json()) as {
        found?: boolean;
        customer?: MatchedCustomer | null;
      };
      if (res.ok && data.found && data.customer) {
        setLookupStatus('found');
        setMatchedCustomer(data.customer);
        setCustomerName(data.customer.name);
        setCustomerEmail(data.customer.email || '');
      } else {
        setLookupStatus('new');
        setMatchedCustomer(null);
      }
    } catch {
      setLookupStatus('idle');
    }
  }, []);

  useEffect(() => {
    if (customerPhone.length === 10) {
      const timer = setTimeout(() => {
        lookupCustomerByPhone(customerPhone);
      }, 200);
      return () => clearTimeout(timer);
    } else {
      setLookupStatus('idle');
      setMatchedCustomer(null);
    }
  }, [customerPhone, lookupCustomerByPhone]);

  async function handleQuickCreateClient() {
    setError('');
    setInfoNotice('');
    if (customerPhone.length !== 10 || !customerName.trim()) {
      setError('Enter both 10-digit phone and client name to create account.');
      return;
    }
    setCreatingClient(true);
    try {
      const res = await fetch('/api/admin/pos/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
        credentials: 'include',
        body: JSON.stringify({
          name: customerName.trim(),
          phone: customerPhone,
          email: customerEmail.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        customer?: MatchedCustomer;
        created?: boolean;
        error?: string;
      };
      if (!res.ok || !data.customer) {
        setError(data.error || 'Could not create client.');
        return;
      }
      setMatchedCustomer(data.customer);
      setLookupStatus('found');
      setInfoNotice(
        data.created
          ? `Client account created for ${data.customer.name}. They can now log in via OTP to view bills.`
          : `Linked existing client ${data.customer.name}.`
      );
    } catch {
      setError('Network error creating client.');
    } finally {
      setCreatingClient(false);
    }
  }

  function addToCart(description: string, unitPriceInr: number) {
    setCart((prev) => {
      const existing = prev.find((i) => i.description === description);
      if (existing) {
        return prev.map((i) =>
          i.description === description ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          key: `${description}-${Date.now()}`,
          description,
          quantity: 1,
          unitPriceInr,
          stylistId: defaultStylistId,
        },
      ];
    });
  }

  function updateQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }

  const subtotalInr = cart.reduce((sum, i) => sum + i.quantity * i.unitPriceInr, 0);

  async function applyCoupon() {
    setCouponMessage('');
    if (!couponCode.trim() || subtotalInr <= 0) return;
    try {
      const res = await fetch('/api/public/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, subtotalInr }),
      });
      const data = (await res.json()) as {
        discountInr?: number;
        code?: string;
        error?: string;
      };
      if (!res.ok) {
        setCouponSavingsInr(0);
        setCouponMessage(data.error || 'Invalid coupon.');
        return;
      }
      setCouponSavingsInr(data.discountInr || 0);
      setCouponMessage(`${data.code || couponCode} applied (-${formatInr(data.discountInr || 0)})`);
    } catch {
      setCouponMessage('Unable to verify coupon.');
    }
  }

  const manualDisc = Math.max(0, Number(manualDiscountInr) || 0);
  const totalDiscount = Math.min(subtotalInr, manualDisc + couponSavingsInr);
  const taxableAmount = Math.max(0, subtotalInr - totalDiscount);
  const gstApplied = Boolean(settings?.isGstEnabled);
  const gstPercent = settings?.gstPercent ?? 18;
  const gstAmountInr = gstApplied ? Math.round((taxableAmount * gstPercent) / 100) : 0;
  const grandTotal = taxableAmount + gstAmountInr;

  const matchedAffiliate = affiliates.find(
    (a) => a.referralCode.toUpperCase() === affiliateCode.trim().toUpperCase()
  );
  const estimatedCommission = matchedAffiliate
    ? Math.round((taxableAmount * matchedAffiliate.commissionRate) / 100)
    : 0;

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!customerName.trim() || cart.length === 0) {
      setError('Enter client name and add at least one service or package.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/pos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
        credentials: 'include',
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim() || null,
          customerEmail: customerEmail.trim() || null,
          stylistId: defaultStylistId || null,
          paymentMethod,
          couponCode: couponSavingsInr > 0 ? couponCode : null,
          affiliateCode: hasReferral && affiliateCode.trim() ? affiliateCode.trim().toUpperCase() : null,
          manualDiscountInr: manualDisc,
          items: cart.map((i) => ({
            description: i.description,
            quantity: i.quantity,
            unitPriceInr: i.unitPriceInr,
            stylistId: i.stylistId || defaultStylistId || null,
          })),
        }),
      });
      const data = (await res.json()) as { invoice?: { id: string }; error?: string };
      if (!res.ok || !data.invoice) {
        setError(data.error || 'Checkout failed.');
        return;
      }
      router.push(`/admin-invoice/InvoicePreview.html?id=${encodeURIComponent(data.invoice.id)}`);
    } catch {
      setError('Network error during checkout.');
    } finally {
      setSubmitting(false);
    }
  }

  const filteredServices = services.filter((s) =>
    `${s.name} ${s.category.name}`.toLowerCase().includes(search.toLowerCase())
  );
  const filteredPackages = packages.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="pos" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
              {gstApplied ? `GST Tax Billing (${gstPercent}%)` : 'Non-GST Bill of Supply'}
            </span>
            <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
              Studio POS Billing
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin-users/UsersDirectory.html"
              className="px-3.5 py-2 rounded-sm border border-royal-border bg-admin-bg font-label text-label-md hover:border-antique-gold"
            >
              Client Directory
            </Link>
            <Link
              href="/admin-invoice/InvoicePreview.html"
              className="px-3.5 py-2 rounded-sm border border-royal-border bg-admin-bg font-label text-label-md hover:border-antique-gold"
            >
              Recent Invoices →
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Item Picker */}
          <section className="lg:col-span-7 bg-light-surface-card border border-royal-border rounded-md p-4 sm:p-5 flex flex-col gap-4">
            <div className="relative">
              <span
                className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant text-body-lg"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search service or package..."
                className="w-full pl-10 pr-4 py-2.5 rounded-sm border border-royal-border bg-admin-bg font-body text-body-md focus:border-antique-gold focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 border-b border-royal-border pb-3">
              <button
                type="button"
                onClick={() => setTab('services')}
                className={`px-4 py-1.5 rounded-sm font-label text-label-md font-semibold cursor-pointer ${
                  tab === 'services'
                    ? 'bg-matte-black text-champagne-gold'
                    : 'bg-admin-bg text-royal-text hover:bg-light-surface-container'
                }`}
              >
                Services ({services.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('packages')}
                className={`px-4 py-1.5 rounded-sm font-label text-label-md font-semibold cursor-pointer ${
                  tab === 'packages'
                    ? 'bg-matte-black text-champagne-gold'
                    : 'bg-admin-bg text-royal-text hover:bg-light-surface-container'
                }`}
              >
                Packages ({packages.length})
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[600px] overflow-y-auto pr-1">
              {tab === 'services'
                ? filteredServices.map((svc) => (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => addToCart(svc.name, svc.priceInr)}
                      className="text-left p-3.5 rounded-sm border border-royal-border bg-admin-bg hover:border-antique-gold transition-colors flex flex-col justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <span className="font-label text-label-sm text-accent-text">
                          {svc.category.name}
                        </span>
                        <p className="font-title text-title-md text-royal-text mt-0.5">{svc.name}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-royal-border">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          {formatDuration(svc.durationMinutes)}
                        </span>
                        <span className="font-title text-title-md text-royal-text tabular-nums">
                          {formatInr(svc.priceInr)}
                        </span>
                      </div>
                    </button>
                  ))
                : filteredPackages.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => addToCart(pkg.name, pkg.packagePriceInr)}
                      className="text-left p-3.5 rounded-sm border border-royal-border bg-admin-bg hover:border-antique-gold transition-colors flex flex-col justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <span className="font-label text-label-sm text-accent-text">Package</span>
                        <p className="font-title text-title-md text-royal-text mt-0.5">{pkg.name}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-royal-border">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          {pkg.totalSittings} Sittings
                        </span>
                        <span className="font-title text-title-md text-royal-text tabular-nums">
                          {formatInr(pkg.packagePriceInr)}
                        </span>
                      </div>
                    </button>
                  ))}
            </div>
          </section>

          {/* Right Panel: Client Lookup + Affiliate + Cart Checkout */}
          <form
            onSubmit={handleCheckout}
            className="lg:col-span-5 bg-light-surface-card border border-royal-border rounded-md p-4 sm:p-5 flex flex-col gap-4 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-royal-border pb-3">
              <h2 className="font-title text-title-lg text-royal-text">Current Bill</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-matte-black text-champagne-gold font-label text-label-sm">
                {gstApplied ? 'GST Enabled' : 'Non-GST Studio'}
              </span>
            </div>

            {error && (
              <div className="p-3 rounded-sm bg-danger-container text-on-danger-container font-body text-body-sm">
                {error}
              </div>
            )}
            {infoNotice && (
              <div className="p-3 rounded-sm bg-success-container text-on-success-container font-body text-body-sm">
                {infoNotice}
              </div>
            )}

            {/* Step 1: Phone Lookup & Auto-Create Client */}
            <div className="bg-admin-bg border border-royal-border rounded-sm p-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm uppercase tracking-wider text-accent-text font-semibold">
                  1. Client Phone Lookup / Auto-Create
                </span>
                {lookupStatus === 'loading' && (
                  <span className="font-label text-[11px] text-light-on-surface-variant">
                    Searching...
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="tel"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) =>
                    setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="Enter 10-digit mobile"
                  className="flex-1 min-w-0 rounded-sm border border-royal-border bg-light-surface-card px-3 py-2 font-body text-body-sm tabular-nums"
                />
                <button
                  type="button"
                  disabled={customerPhone.length !== 10}
                  onClick={() => lookupCustomerByPhone(customerPhone)}
                  className="px-3.5 py-2 rounded-sm bg-matte-black text-champagne-gold font-label text-label-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  Fetch
                </button>
              </div>

              {lookupStatus === 'found' && matchedCustomer && (
                <div className="p-2.5 rounded-sm bg-success-container/80 border border-success/30 text-on-success-container flex flex-col gap-1 text-label-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">✓ Returning Client Linked</span>
                    <span className="tabular-nums font-semibold">
                      Spent {formatInr(matchedCustomer.totalSpentInr)}
                    </span>
                  </div>
                  <p>
                    {matchedCustomer.invoicesCount} past bills · {matchedCustomer.appointmentsCount}{' '}
                    bookings · {matchedCustomer.activePackages} active pkg
                  </p>
                </div>
              )}

              {lookupStatus === 'new' && (
                <div className="p-2.5 rounded-sm bg-accent-container/70 border border-antique-gold/50 text-on-accent-container flex flex-wrap items-center justify-between gap-2 text-label-sm">
                  <span>New client — will be saved automatically on bill checkout.</span>
                  <button
                    type="button"
                    disabled={creatingClient || !customerName.trim()}
                    onClick={handleQuickCreateClient}
                    className="px-2.5 py-1 rounded-sm bg-matte-black text-champagne-gold font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {creatingClient ? 'Saving...' : 'Create Now'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Client Name *</span>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Diya Malhotra"
                    className="rounded-sm border border-royal-border bg-light-surface-card px-3 py-2 font-body text-body-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold">Email (Optional)</span>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="client@example.in"
                    className="rounded-sm border border-royal-border bg-light-surface-card px-3 py-2 font-body text-body-sm"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Primary Stylist</span>
                <select
                  value={defaultStylistId}
                  onChange={(e) => setDefaultStylistId(e.target.value)}
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
                >
                  <option value="">Studio / Unassigned</option>
                  {stylists.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Payment Method</span>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as 'UPI' | 'CASH' | 'CARD' | 'SPLIT')
                  }
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
                >
                  <option value="UPI">UPI (GPay / PhonePe)</option>
                  <option value="CASH">Cash</option>
                  <option value="CARD">Credit / Debit Card</option>
                  <option value="SPLIT">Split (UPI + Cash)</option>
                </select>
              </label>
            </div>

            {/* Cart Items */}
            <div className="border-y border-royal-border py-3 flex flex-col gap-2.5 max-h-52 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant text-center py-4">
                  Tap services or packages on the left to add them to this bill.
                </p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 bg-admin-bg px-3 py-2 rounded-sm border border-royal-border"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-md text-royal-text truncate">
                        {item.description}
                      </p>
                      <p className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                        {formatInr(item.unitPriceInr)} × {item.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, -1)}
                        className="w-6 h-6 rounded-sm border border-royal-border bg-light-surface-card font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-label text-label-md font-semibold tabular-nums">
                        {formatInr(item.quantity * item.unitPriceInr)}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, 1)}
                        className="w-6 h-6 rounded-sm border border-royal-border bg-light-surface-card font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Coupon & Manual Discount */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Coupon Code</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="QUEEN10"
                    className="flex-1 min-w-0 rounded-sm border border-royal-border bg-admin-bg px-2.5 py-1.5 font-body text-body-sm uppercase"
                  />
                  <button
                    type="button"
                    onClick={applyCoupon}
                    className="px-2.5 py-1.5 rounded-sm bg-matte-black text-champagne-gold font-label text-label-sm cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponMessage && (
                  <span className="font-label text-label-sm text-accent-text">{couponMessage}</span>
                )}
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Manual Discount (₹)</span>
                <input
                  type="number"
                  min={0}
                  value={manualDiscountInr}
                  onChange={(e) => setManualDiscountInr(e.target.value)}
                  placeholder="0"
                  className="rounded-sm border border-royal-border bg-admin-bg px-2.5 py-1.5 font-body text-body-sm tabular-nums"
                />
              </label>
            </div>

            {/* Dedicated Affiliate / Referral Section */}
            <div className="bg-admin-bg border border-antique-gold/40 rounded-sm p-3.5 flex flex-col gap-2.5">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-label text-label-sm font-semibold text-royal-text">
                  Referred by Affiliate Partner?
                </span>
                <input
                  type="checkbox"
                  checked={hasReferral}
                  onChange={(e) => {
                    setHasReferral(e.target.checked);
                    if (!e.target.checked) setAffiliateCode('');
                  }}
                  className="h-4 w-4 rounded-sm text-antique-gold"
                />
              </label>

              {hasReferral && (
                <div className="flex flex-col gap-2 pt-1">
                  {affiliates.length > 0 && (
                    <select
                      aria-label="Select Affiliate Partner"
                      value={matchedAffiliate?.referralCode || ''}
                      onChange={(e) => setAffiliateCode(e.target.value)}
                      className="rounded-sm border border-royal-border bg-light-surface-card px-2.5 py-2 text-body-sm"
                    >
                      <option value="">Select active partner...</option>
                      {affiliates.map((a) => (
                        <option key={a.id} value={a.referralCode}>
                          {a.referralCode} — {a.user.name} ({a.commissionRate}%)
                        </option>
                      ))}
                    </select>
                  )}

                  <input
                    type="text"
                    value={affiliateCode}
                    onChange={(e) => setAffiliateCode(e.target.value.toUpperCase())}
                    placeholder="Or enter referral code (e.g. RHEA15)"
                    className="rounded-sm border border-royal-border bg-light-surface-card px-2.5 py-1.5 text-body-sm uppercase"
                  />

                  {matchedAffiliate && (
                    <div className="flex items-center justify-between text-label-sm bg-matte-black text-champagne-gold px-3 py-1.5 rounded-sm">
                      <span>Partner: {matchedAffiliate.user.name}</span>
                      <span className="tabular-nums font-semibold">
                        Est. Payout {formatInr(estimatedCommission)} ({matchedAffiliate.commissionRate}%)
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Totals Summary */}
            <div className="bg-admin-bg border border-royal-border rounded-sm p-3.5 flex flex-col gap-1.5 font-label text-label-md tabular-nums">
              <div className="flex justify-between text-light-on-surface-variant">
                <span>Subtotal</span>
                <span>{formatInr(subtotalInr)}</span>
              </div>
              {totalDiscount > 0 && (
                <div className="flex justify-between text-on-success-container">
                  <span>Discount Applied</span>
                  <span>- {formatInr(totalDiscount)}</span>
                </div>
              )}
              {gstApplied && (
                <div className="flex justify-between text-light-on-surface-variant">
                  <span>GST ({gstPercent}%)</span>
                  <span>{formatInr(gstAmountInr)}</span>
                </div>
              )}
              <div className="flex justify-between font-title text-title-lg text-royal-text pt-2 border-t border-royal-border">
                <span>Grand Total</span>
                <span>{formatInr(grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="w-full py-3 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-lg font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Generating Invoice...' : `Complete Bill (${formatInr(grandTotal)})`}
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}

export default function POSBillingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-admin-bg flex items-center justify-center font-body text-body-md">
          Loading POS Billing...
        </div>
      }
    >
      <POSBillingContent />
    </Suspense>
  );
}
