'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';
import { formatDuration, formatInr } from '@/lib/format';

interface AppointmentItem {
  id: string;
  bookingCode: string;
  scheduledAt: string;
  durationMinutes: number;
  status: 'PENDING' | 'CONFIRMED' | 'IN_SERVICE' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  source: string;
  totalInr: number;
  notes: string | null;
  customer: { id: string; name: string; phone: string };
  stylist: { id: string; name: string; specialty: string | null } | null;
  service: { id: string; name: string; priceInr: number; durationMinutes: number } | null;
  package: { id: string; name: string; packagePriceInr: number } | null;
}

interface StylistOption {
  id: string;
  name: string;
  specialty: string | null;
}

interface ServiceOption {
  id: string;
  name: string;
  priceInr: number;
  durationMinutes: number;
}

export default function AppointmentCalendarPage() {
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [stylists, setStylists] = useState<StylistOption[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [stylistFilter, setStylistFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [stylistId, setStylistId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('2026-12-20T14:00');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadCalendar = useCallback(async (selectedStylist: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/calendar?stylistId=${encodeURIComponent(selectedStylist)}`,
        { credentials: 'include' }
      );
      const data = (await res.json()) as {
        appointments?: AppointmentItem[];
        stylists?: StylistOption[];
        services?: ServiceOption[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Unable to load calendar.');
        return;
      }
      setAppointments(data.appointments || []);
      setStylists(data.stylists || []);
      setServices(data.services || []);
      if (data.services && data.services.length > 0 && !serviceId) {
        setServiceId(data.services[0].id);
      }
    } catch {
      setError('Network error loading calendar.');
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    loadCalendar(stylistFilter);
  }, [stylistFilter, loadCalendar]);

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          customerName,
          customerPhone,
          serviceId,
          stylistId: stylistId || null,
          scheduledAt,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to create appointment.');
        return;
      }
      setCustomerName('');
      setCustomerPhone('');
      setShowCreate(false);
      await loadCalendar(stylistFilter);
    } catch {
      setError('Network error creating appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    const res = await fetch('/api/admin/calendar', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) await loadCalendar(stylistFilter);
  }

  const statusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return 'bg-success-container text-on-success-container';
      case 'IN_SERVICE':
        return 'bg-accent-container text-on-accent-container';
      case 'COMPLETED':
        return 'bg-matte-black text-champagne-gold';
      case 'CANCELLED':
        return 'bg-danger-container text-on-danger-container';
      default:
        return 'bg-warning-container text-on-warning-container';
    }
  };

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="calendar" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
              Studio Schedule
            </span>
            <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
              Appointment Calendar
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by stylist"
              value={stylistFilter}
              onChange={(e) => setStylistFilter(e.target.value)}
              className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
            >
              <option value="all">All Stylists</option>
              {stylists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.specialty || 'Stylist'})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="px-4 py-2 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-md font-semibold"
            >
              {showCreate ? 'Close' : '+ New Booking'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-gutter-xl flex flex-col gap-6">
          {error && (
            <div className="p-3.5 rounded-sm bg-danger-container text-on-danger-container font-body text-body-sm">
              {error}
            </div>
          )}

          {showCreate && (
            <form
              onSubmit={handleCreateBooking}
              className="bg-light-surface-card border border-antique-gold/50 rounded-md p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Client Name *</span>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Rhea Mehta"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Client Mobile *</span>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="9820451291"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Service *</span>
                <select
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatInr(s.priceInr)})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold">Date, Time &amp; Stylist</span>
                <div className="flex flex-col gap-1.5">
                  <input
                    type="datetime-local"
                    required
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="rounded-sm border border-royal-border bg-admin-bg px-2.5 py-1.5 font-body text-body-sm"
                  />
                  <select
                    value={stylistId}
                    onChange={(e) => setStylistId(e.target.value)}
                    className="rounded-sm border border-royal-border bg-admin-bg px-2.5 py-1.5 font-body text-body-sm"
                  >
                    <option value="">Any Specialist</option>
                    {stylists.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2.5 rounded-sm bg-matte-black text-champagne-gold font-label text-label-md font-semibold disabled:opacity-60"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </form>
          )}

          {/* Stylist Summary Columns */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {stylists.map((s) => {
              const count = appointments.filter(
                (a) => a.stylist?.id === s.id && a.status !== 'CANCELLED'
              ).length;
              return (
                <div
                  key={s.id}
                  className="bg-light-surface-card border border-royal-border rounded-md p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="font-title text-title-md text-royal-text">{s.name}</p>
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      {s.specialty || 'Studio Specialist'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm font-semibold tabular-nums">
                    {count} appts
                  </span>
                </div>
              );
            })}
          </section>

          {/* Schedule Table / Mobile Cards */}
          <section className="bg-light-surface-card border border-royal-border rounded-md overflow-hidden shadow-sm">
            {loading ? (
              <div className="p-8 text-center font-body text-body-md text-light-on-surface-variant">
                Loading appointment schedule...
              </div>
            ) : appointments.length === 0 ? (
              <div className="p-8 text-center font-body text-body-md text-light-on-surface-variant">
                No appointments found for the selected filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="bg-admin-bg border-b border-royal-border font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                      <th className="py-3 px-4">Code &amp; Slot</th>
                      <th className="py-3 px-4">Client</th>
                      <th className="py-3 px-4">Ritual / Package</th>
                      <th className="py-3 px-4">Stylist</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-royal-border font-body text-body-sm">
                    {appointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-admin-bg/60">
                        <td className="py-3.5 px-4">
                          <p className="font-label text-label-sm font-semibold text-royal-text tabular-nums">
                            {appt.bookingCode}
                          </p>
                          <p className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                            {new Date(appt.scheduledAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-royal-text">{appt.customer.name}</p>
                          <p className="text-light-on-surface-variant tabular-nums">
                            +91 {appt.customer.phone}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-royal-text">
                            {appt.service?.name || appt.package?.name || 'Custom Suite'}
                          </p>
                          <p className="text-light-on-surface-variant">
                            {formatDuration(appt.durationMinutes)} · {appt.source}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-royal-text">
                          {appt.stylist?.name || 'Unassigned'}
                        </td>
                        <td className="py-3.5 px-4 font-semibold tabular-nums">
                          {formatInr(appt.totalInr)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full font-label text-label-sm font-medium ${statusBadge(
                              appt.status
                            )}`}
                          >
                            {appt.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <select
                            aria-label={`Update status for ${appt.bookingCode}`}
                            value={appt.status}
                            onChange={(e) => updateStatus(appt.id, e.target.value)}
                            className="rounded-sm border border-royal-border bg-admin-bg px-2.5 py-1 font-label text-label-sm"
                          >
                            <option value="PENDING">Pending</option>
                            <option value="CONFIRMED">Confirmed</option>
                            <option value="IN_SERVICE">In Service</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                            <option value="NO_SHOW">No Show</option>
                          </select>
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
