'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AdminSidebar from '@/components/AdminSidebar';
import { formatInr } from '@/lib/format';

interface UserSummary {
  totalUsers: number;
  customers: number;
  affiliates: number;
  stylists: number;
  staffAndAdmins: number;
}

interface UserRow {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  role: string;
  specialty: string | null;
  isActive: boolean;
  createdAt: string;
  totalSpentInr: number;
  lastVisitAt: string | null;
  affiliateProfile: {
    referralCode: string;
    commissionRate: number;
    totalEarningsInr: number;
    isApproved: boolean;
  } | null;
  counts: {
    customerAppointments: number;
    customerInvoices: number;
    customerPackages: number;
  };
}

interface UserDetail {
  user: {
    id: string;
    name: string;
    email: string | null;
    phone: string;
    role: string;
    specialty: string | null;
    isActive: boolean;
    createdAt: string;
    affiliateProfile: {
      referralCode: string;
      instagramHandle: string | null;
      commissionRate: number;
      totalEarningsInr: number;
      pendingPayoutInr: number;
      isApproved: boolean;
    } | null;
    customerPackages: Array<{
      id: string;
      sittingsTotal: number;
      sittingsRemaining: number;
      status: string;
      package: { name: string; packagePriceInr: number };
    }>;
    customerAppointments: Array<{
      id: string;
      bookingCode: string;
      scheduledAt: string;
      status: string;
      totalInr: number;
      affiliateCode: string | null;
      service: { name: string } | null;
      package: { name: string } | null;
      stylist: { name: string } | null;
    }>;
  };
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    totalInr: number;
    paymentMethod: string;
    affiliateCode: string | null;
    couponCode: string | null;
    createdAt: string;
    stylist: { name: string } | null;
    items: Array<{ id: string; description: string; quantity: number; totalInr: number }>;
  }>;
  stats: {
    totalSpentInr: number;
    invoicesCount: number;
    appointmentsCount: number;
    activePackagesCount: number;
  };
}

export default function UsersDirectoryPage() {
  const [summary, setSummary] = useState<UserSummary>({
    totalUsers: 0,
    customers: 0,
    affiliates: 0,
    stylists: 0,
    staffAndAdmins: 0,
  });
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Add user state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState('CUSTOMER');
  const [creating, setCreating] = useState(false);

  // Client-wise detail drawer state
  const [selectedDetail, setSelectedDetail] = useState<UserDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (roleFilter !== 'ALL') qs.set('role', roleFilter);
      if (search.trim()) qs.set('q', search.trim());
      const res = await fetch(`/api/admin/users?${qs.toString()}`, {
        credentials: 'include',
      });
      const data = (await res.json()) as {
        summary?: UserSummary;
        users?: UserRow[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Unable to load users.');
        return;
      }
      if (data.summary) setSummary(data.summary);
      setUsers(data.users || []);
    } catch {
      setError('Network error loading users directory.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadUsers();
    }, 150);
    return () => clearTimeout(t);
  }, [loadUsers]);

  async function openClientDetail(userId: string) {
    setLoadingDetail(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/users?detailId=${encodeURIComponent(userId)}`, {
        credentials: 'include',
      });
      const data = (await res.json()) as UserDetail & { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to load client history.');
        return;
      }
      setSelectedDetail(data);
    } catch {
      setError('Network error loading client history.');
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
        credentials: 'include',
        body: JSON.stringify({
          name: newName,
          phone: newPhone,
          email: newEmail,
          role: newRole,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to create user.');
        return;
      }
      setNotice('New user created successfully.');
      setNewName('');
      setNewPhone('');
      setNewEmail('');
      setNewRole('CUSTOMER');
      setShowAddForm(false);
      await loadUsers();
    } catch {
      setError('Network error creating user.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="users" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
              Client CRM &amp; Directory
            </span>
            <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
              Total Users &amp; Client-Wise History
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="px-4 py-2 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-md font-semibold cursor-pointer"
          >
            {showAddForm ? 'Close Form' : '+ Add Client / User'}
          </button>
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

          {/* KPI Summary Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-matte-black text-ivory-text border border-antique-gold/40 rounded-md p-4 sm:p-5 flex flex-col gap-1">
              <span className="font-label text-label-sm text-champagne-gold">Total Users</span>
              <p className="font-title text-headline-md text-ivory-text tabular-nums">
                {summary.totalUsers}
              </p>
              <span className="font-label text-label-sm text-ivory-text/70">All studio accounts</span>
            </div>
            <div className="bg-light-surface-card border border-royal-border rounded-md p-4 sm:p-5 flex flex-col gap-1">
              <span className="font-label text-label-sm text-accent-text">Clients / Customers</span>
              <p className="font-title text-headline-md text-royal-text tabular-nums">
                {summary.customers}
              </p>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Billing &amp; OTP login ready
              </span>
            </div>
            <div className="bg-light-surface-card border border-royal-border rounded-md p-4 sm:p-5 flex flex-col gap-1">
              <span className="font-label text-label-sm text-accent-text">Affiliate Partners</span>
              <p className="font-title text-headline-md text-royal-text tabular-nums">
                {summary.affiliates}
              </p>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Active referral codes
              </span>
            </div>
            <div className="bg-light-surface-card border border-royal-border rounded-md p-4 sm:p-5 flex flex-col gap-1">
              <span className="font-label text-label-sm text-accent-text">Staff &amp; Admins</span>
              <p className="font-title text-headline-md text-royal-text tabular-nums">
                {summary.staffAndAdmins}
              </p>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {summary.stylists} stylists active
              </span>
            </div>
          </section>

          {showAddForm && (
            <form
              onSubmit={handleCreateUser}
              className="bg-light-surface-card border border-royal-border rounded-md p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end shadow-sm"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Full Name *</span>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Priya Mehta"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">10-Digit Mobile *</span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9820451299"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Email (Optional)</span>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="client@example.in"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Role</span>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                >
                  <option value="CUSTOMER">Customer</option>
                  <option value="AFFILIATE">Affiliate</option>
                  <option value="STYLIST">Stylist</option>
                  <option value="RECEPTIONIST">Receptionist</option>
                  <option value="MANAGER">Manager</option>
                </select>
              </label>
              <button
                type="submit"
                disabled={creating}
                className="py-2 rounded-sm bg-matte-black text-champagne-gold font-label text-label-md font-semibold disabled:opacity-60 cursor-pointer"
              >
                {creating ? 'Creating...' : 'Save User'}
              </button>
            </form>
          )}

          {/* Filter & Table */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div
              className={`${
                selectedDetail ? 'xl:col-span-7' : 'xl:col-span-12'
              } bg-light-surface-card border border-royal-border rounded-md p-5 flex flex-col gap-4 shadow-sm`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'ALL', label: `All (${summary.totalUsers})` },
                    { key: 'CUSTOMER', label: `Customers (${summary.customers})` },
                    { key: 'AFFILIATE', label: `Affiliates (${summary.affiliates})` },
                    { key: 'STAFF', label: `Staff (${summary.staffAndAdmins})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setRoleFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                        roleFilter === tab.key
                          ? 'bg-matte-black text-champagne-gold'
                          : 'bg-admin-bg border border-royal-border text-royal-text'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, phone, email..."
                  className="w-full sm:w-64 rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </div>

              {loading ? (
                <p className="py-8 text-center font-body text-body-sm text-light-on-surface-variant">
                  Loading users...
                </p>
              ) : users.length === 0 ? (
                <p className="py-8 text-center font-body text-body-sm text-light-on-surface-variant">
                  No users found for this filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[650px]">
                    <thead>
                      <tr className="border-b border-royal-border font-label text-label-sm uppercase text-light-on-surface-variant">
                        <th className="py-3 pr-3">Name &amp; Contact</th>
                        <th className="py-3 px-3">Role</th>
                        <th className="py-3 px-3 text-right">Bills</th>
                        <th className="py-3 px-3 text-right">Total Spend</th>
                        <th className="py-3 pl-3 text-right">History</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-royal-border font-body text-body-sm">
                      {users.map((u) => (
                        <tr
                          key={u.id}
                          className={
                            selectedDetail?.user.id === u.id ? 'bg-accent-container/30' : ''
                          }
                        >
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-royal-text">{u.name}</p>
                            <p className="text-label-sm text-light-on-surface-variant tabular-nums">
                              +91 {u.phone}
                              {u.email ? ` · ${u.email}` : ''}
                            </p>
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded-full bg-admin-bg border border-royal-border font-label text-[11px]">
                              {u.role.replace('_', ' ')}
                            </span>
                            {u.affiliateProfile && (
                              <span className="ml-1.5 font-label text-[11px] text-accent-text font-semibold">
                                {u.affiliateProfile.referralCode}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums">
                            {u.counts.customerInvoices}
                          </td>
                          <td className="py-3 px-3 text-right font-semibold tabular-nums">
                            {formatInr(u.totalSpentInr)}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => openClientDetail(u.id)}
                              className="px-3 py-1 rounded-sm bg-matte-black text-champagne-gold font-label text-label-sm cursor-pointer"
                            >
                              View Data
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Client-Wise History Drawer */}
            {selectedDetail && (
              <aside className="xl:col-span-5 bg-light-surface-card border border-antique-gold/60 rounded-md p-5 flex flex-col gap-4 shadow-md">
                <div className="flex items-start justify-between gap-2 border-b border-royal-border pb-3">
                  <div>
                    <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
                      {selectedDetail.user.role.replace('_', ' ')} Profile
                    </span>
                    <h2 className="font-headline text-headline-sm text-royal-text">
                      {selectedDetail.user.name}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      +91 {selectedDetail.user.phone}
                      {selectedDetail.user.email ? ` · ${selectedDetail.user.email}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDetail(null)}
                    className="px-2.5 py-1 rounded-sm border border-royal-border font-label text-label-sm cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                {loadingDetail ? (
                  <p className="py-4 text-center text-body-sm">Loading history...</p>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-3 rounded-sm bg-admin-bg border border-royal-border">
                        <p className="font-label text-[11px] text-light-on-surface-variant">
                          Total Spend
                        </p>
                        <p className="font-title text-title-md tabular-nums">
                          {formatInr(selectedDetail.stats.totalSpentInr)}
                        </p>
                      </div>
                      <div className="p-3 rounded-sm bg-admin-bg border border-royal-border">
                        <p className="font-label text-[11px] text-light-on-surface-variant">
                          Invoices
                        </p>
                        <p className="font-title text-title-md tabular-nums">
                          {selectedDetail.stats.invoicesCount}
                        </p>
                      </div>
                      <div className="p-3 rounded-sm bg-admin-bg border border-royal-border">
                        <p className="font-label text-[11px] text-light-on-surface-variant">
                          Bookings
                        </p>
                        <p className="font-title text-title-md tabular-nums">
                          {selectedDetail.stats.appointmentsCount}
                        </p>
                      </div>
                    </div>

                    {selectedDetail.user.affiliateProfile && (
                      <div className="p-3 rounded-sm bg-matte-black text-ivory-text text-label-sm flex items-center justify-between">
                        <span>
                          Affiliate Code:{' '}
                          <strong className="text-champagne-gold">
                            {selectedDetail.user.affiliateProfile.referralCode}
                          </strong>{' '}
                          ({selectedDetail.user.affiliateProfile.commissionRate}%)
                        </span>
                        <span className="tabular-nums text-champagne-gold">
                          Earned {formatInr(selectedDetail.user.affiliateProfile.totalEarningsInr)}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <h3 className="font-title text-title-md">
                          Client Invoices ({selectedDetail.invoices.length})
                        </h3>
                        <Link
                          href={`/admin-pos/POSBilling.html?phone=${encodeURIComponent(selectedDetail.user.phone)}`}
                          className="font-label text-label-sm text-accent-text hover:underline"
                        >
                          + Create Bill →
                        </Link>
                      </div>
                      {selectedDetail.invoices.length === 0 ? (
                        <p className="text-body-sm text-light-on-surface-variant bg-admin-bg p-3 rounded-sm">
                          No POS bills recorded yet for this client.
                        </p>
                      ) : (
                        <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                          {selectedDetail.invoices.map((inv) => (
                            <div
                              key={inv.id}
                              className="p-3 rounded-sm bg-admin-bg border border-royal-border flex flex-col gap-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-label text-label-md font-semibold tabular-nums">
                                  {inv.invoiceNumber}
                                </span>
                                <span className="font-title text-title-md tabular-nums">
                                  {formatInr(inv.totalInr)}
                                </span>
                              </div>
                              <p className="text-label-sm text-light-on-surface-variant">
                                {inv.items.map((i) => i.description).join(', ')}
                              </p>
                              <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant pt-1">
                                <span>
                                  {new Date(inv.createdAt).toLocaleDateString('en-IN')} ·{' '}
                                  {inv.paymentMethod}
                                  {inv.affiliateCode ? ` · Ref: ${inv.affiliateCode}` : ''}
                                </span>
                                <Link
                                  href={`/admin-invoice/InvoicePreview.html?id=${encodeURIComponent(inv.id)}`}
                                  className="text-accent-text font-semibold hover:underline"
                                >
                                  View Receipt
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {selectedDetail.user.customerAppointments.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <h3 className="font-title text-title-md">
                          Recent Bookings ({selectedDetail.user.customerAppointments.length})
                        </h3>
                        <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
                          {selectedDetail.user.customerAppointments.map((a) => (
                            <div
                              key={a.id}
                              className="p-2.5 rounded-sm bg-admin-bg border border-royal-border flex items-center justify-between text-label-sm"
                            >
                              <div>
                                <p className="font-semibold text-royal-text">
                                  {a.service?.name || a.package?.name || 'Studio Visit'}
                                </p>
                                <p className="text-light-on-surface-variant">
                                  {new Date(a.scheduledAt).toLocaleDateString('en-IN')} · {a.status}
                                </p>
                              </div>
                              <span className="font-semibold tabular-nums">
                                {formatInr(a.totalInr)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </aside>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
