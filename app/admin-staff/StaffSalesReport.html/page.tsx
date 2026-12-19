'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';
import { formatInr } from '@/lib/format';

interface StaffMember {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  role: string;
  specialty: string | null;
  commissionRate: number;
  monthlyTarget: number;
  isActive: boolean;
  revenueInr: number;
  servicesCount: number;
  commissionEarnedInr: number;
  targetPct: number;
}

export default function StaffSalesReportPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('STYLIST');
  const [specialty, setSpecialty] = useState('');
  const [commissionRate, setCommissionRate] = useState('15');
  const [monthlyTarget, setMonthlyTarget] = useState('250000');
  const [password, setPassword] = useState('');

  const [passwordTargetId, setPasswordTargetId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/staff', { credentials: 'include' });
      const data = (await res.json()) as { staff?: StaffMember[]; error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to load staff report.');
        return;
      }
      setStaff(data.staff || []);
    } catch {
      setError('Network error loading staff report.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name,
          phone,
          email,
          role,
          specialty,
          commissionRate: Number(commissionRate) || 15,
          monthlyTarget: Number(monthlyTarget) || 250000,
          password,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to add staff member.');
        return;
      }
      setName('');
      setPhone('');
      setEmail('');
      setSpecialty('');
      setPassword('');
      setShowAdd(false);
      setNotice('Staff member added to studio roster.');
      await loadStaff();
    } catch {
      setError('Network error creating staff member.');
    }
  }

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordTargetId) return;
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/auth/staff-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userId: passwordTargetId, password: newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to update password.');
        return;
      }
      setPasswordTargetId(null);
      setNewPassword('');
      setNotice('Staff password updated.');
    } catch {
      setError('Network error updating password.');
    }
  }

  async function toggleActive(member: StaffMember) {
    const res = await fetch('/api/admin/staff', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ id: member.id, isActive: !member.isActive }),
    });
    if (res.ok) await loadStaff();
  }

  const totalSales = staff.reduce((s, m) => s + m.revenueInr, 0);
  const totalCommissions = staff.reduce((s, m) => s + m.commissionEarnedInr, 0);
  const activeCount = staff.filter((m) => m.isActive).length;

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="staff" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
              Team &amp; Commissions
            </span>
            <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
              Staff Roster &amp; Sales Report
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="px-4 py-2 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-md font-semibold"
          >
            {showAdd ? 'Close Form' : '+ Add Staff Member'}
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

          {/* Top Summary Cards */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-light-surface-card border border-royal-border rounded-md p-5 flex items-center justify-between shadow-sm">
              <div>
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Total Studio Team
                </span>
                <p className="font-title text-headline-md text-royal-text tabular-nums mt-1">
                  {staff.length}
                </p>
                <span className="font-label text-label-sm text-on-success-container">
                  {activeCount} Active Members
                </span>
              </div>
              <span className="material-symbols-outlined text-headline-lg text-accent-text" aria-hidden="true">
                badge
              </span>
            </div>

            <div className="bg-light-surface-card border border-royal-border rounded-md p-5 flex items-center justify-between shadow-sm">
              <div>
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Attributed Staff Sales
                </span>
                <p className="font-title text-headline-md text-royal-text tabular-nums mt-1">
                  {formatInr(totalSales)}
                </p>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Live POS &amp; Invoice Totals
                </span>
              </div>
              <span className="material-symbols-outlined text-headline-lg text-accent-text" aria-hidden="true">
                trending_up
              </span>
            </div>

            <div className="bg-matte-black text-ivory-text border border-antique-gold/40 rounded-md p-5 flex items-center justify-between shadow-sm">
              <div>
                <span className="font-label text-label-md text-champagne-gold">
                  Total Commissions
                </span>
                <p className="font-title text-headline-md text-champagne-gold tabular-nums mt-1">
                  {formatInr(totalCommissions)}
                </p>
                <span className="font-label text-label-sm text-ivory-text/75">
                  Calculated per stylist rate
                </span>
              </div>
              <span className="material-symbols-outlined text-headline-lg text-champagne-gold" aria-hidden="true">
                account_balance_wallet
              </span>
            </div>
          </section>

          {showAdd && (
            <form
              onSubmit={handleAddStaff}
              className="bg-light-surface-card border border-antique-gold/50 rounded-md p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Full Name *</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Neha Verma"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Mobile (10 digits) *</span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9820451299"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="neha@thequeenstudio.in"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Role *</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                >
                  <option value="STYLIST">Stylist / Artist</option>
                  <option value="RECEPTIONIST">Receptionist</option>
                  <option value="MANAGER">Salon Manager</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Specialty</span>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Bridal & Airbrush"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Commission % &amp; Target ₹</span>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={commissionRate}
                    onChange={(e) => setCommissionRate(e.target.value)}
                    className="w-20 rounded-sm border border-royal-border bg-admin-bg px-2.5 py-2 text-body-sm tabular-nums"
                  />
                  <input
                    type="number"
                    min={10000}
                    value={monthlyTarget}
                    onChange={(e) => setMonthlyTarget(e.target.value)}
                    className="w-full rounded-sm border border-royal-border bg-admin-bg px-2.5 py-2 text-body-sm tabular-nums"
                  />
                </div>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Login Password (min 8)</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Optional initial password"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </label>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-sm bg-matte-black text-champagne-gold font-label text-label-md font-semibold"
              >
                Save Staff Member
              </button>
            </form>
          )}

          {passwordTargetId && (
            <form
              onSubmit={handleSetPassword}
              className="bg-light-surface-card border border-antique-gold rounded-md p-4 flex flex-wrap items-end gap-3"
            >
              <label className="flex flex-col gap-1 flex-1 min-w-[200px]">
                <span className="font-label text-label-sm font-semibold">
                  Set New Staff Password (minimum 8 characters)
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 text-body-sm"
                />
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-sm bg-antique-gold text-matte-black font-label text-label-md font-semibold"
              >
                Update Password
              </button>
              <button
                type="button"
                onClick={() => setPasswordTargetId(null)}
                className="px-3 py-2 rounded-sm border border-royal-border font-label text-label-md"
              >
                Cancel
              </button>
            </form>
          )}

          <section className="bg-light-surface-card border border-royal-border rounded-md p-5 sm:p-gutter-xl flex flex-col gap-4 shadow-sm">
            <h2 className="font-title text-title-lg text-royal-text">
              Staff Roster &amp; Monthly Targets
            </h2>

            {loading ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                Loading staff metrics...
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="border-b border-royal-border font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                      <th className="py-3 pr-4">Team Member</th>
                      <th className="py-3 px-4">Role &amp; Specialty</th>
                      <th className="py-3 px-4">Services</th>
                      <th className="py-3 px-4">Revenue</th>
                      <th className="py-3 px-4">Commission</th>
                      <th className="py-3 px-4">Target Progress</th>
                      <th className="py-3 pl-4 text-right">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-royal-border font-body text-body-sm">
                    {staff.map((m) => (
                      <tr key={m.id}>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-royal-text">{m.name}</p>
                          <p className="text-light-on-surface-variant tabular-nums">
                            +91 {m.phone}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full bg-admin-bg border border-royal-border font-label text-label-sm">
                            {m.role}
                          </span>
                          <p className="text-light-on-surface-variant mt-0.5">
                            {m.specialty || 'Studio Team'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">{m.servicesCount}</td>
                        <td className="py-3.5 px-4 font-semibold tabular-nums">
                          {formatInr(m.revenueInr)}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          {formatInr(m.commissionEarnedInr)} ({m.commissionRate}%)
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 rounded-full bg-admin-bg border border-royal-border overflow-hidden">
                              <div
                                className="h-full bg-antique-gold rounded-full"
                                style={{ width: `${m.targetPct}%` }}
                              />
                            </div>
                            <span className="font-label text-label-sm tabular-nums">
                              {m.targetPct}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setPasswordTargetId(m.id);
                                setNewPassword('');
                              }}
                              className="px-2.5 py-1 rounded-sm border border-royal-border font-label text-label-sm hover:border-antique-gold"
                            >
                              Set Password
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleActive(m)}
                              className={`px-2.5 py-1 rounded-sm font-label text-label-sm ${
                                m.isActive
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-danger-container text-on-danger-container'
                              }`}
                            >
                              {m.isActive ? 'Active' : 'Inactive'}
                            </button>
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
