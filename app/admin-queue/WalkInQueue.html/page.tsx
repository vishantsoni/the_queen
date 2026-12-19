'use client';

import React, { useCallback, useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';
import { formatInr } from '@/lib/format';

interface QueueEntry {
  id: string;
  tokenNumber: string;
  guestName: string;
  guestPhone: string;
  serviceName: string;
  estimatedWaitMin: number;
  status: 'WAITING' | 'CALLED' | 'IN_CHAIR' | 'COMPLETED' | 'CANCELLED';
  notes: string | null;
  assignedStylist: { id: string; name: string; specialty: string | null } | null;
  service: { id: string; name: string; durationMinutes: number; priceInr: number } | null;
}

interface StylistOption {
  id: string;
  name: string;
  specialty: string | null;
}

interface ServiceOption {
  id: string;
  name: string;
  durationMinutes: number;
  priceInr: number;
}

export default function WalkInQueuePage() {
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [stylists, setStylists] = useState<StylistOption[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [assignedStylistId, setAssignedStylistId] = useState('');
  const [estimatedWaitMin, setEstimatedWaitMin] = useState('15');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/queue', { credentials: 'include' });
      const data = (await res.json()) as {
        entries?: QueueEntry[];
        stylists?: StylistOption[];
        services?: ServiceOption[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Unable to load walk-in queue.');
        return;
      }
      setEntries(data.entries || []);
      setStylists(data.stylists || []);
      setServices(data.services || []);
      if (data.services && data.services.length > 0 && !serviceId) {
        setServiceId(data.services[0].id);
      }
    } catch {
      setError('Network error loading queue.');
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          guestName,
          guestPhone,
          serviceId,
          assignedStylistId: assignedStylistId || null,
          estimatedWaitMin: Number(estimatedWaitMin) || 15,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to add guest.');
        return;
      }
      setGuestName('');
      setGuestPhone('');
      setShowAdd(false);
      await loadQueue();
    } catch {
      setError('Network error adding guest.');
    } finally {
      setSubmitting(false);
    }
  }

  async function updateEntry(id: string, patch: { status?: string; assignedStylistId?: string }) {
    try {
      const res = await fetch('/api/admin/queue', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id, ...patch }),
      });
      if (res.ok) await loadQueue();
    } catch {
      setError('Failed to update token.');
    }
  }

  const waitingList = entries.filter((e) => e.status === 'WAITING' || e.status === 'CALLED');
  const inChairList = entries.filter((e) => e.status === 'IN_CHAIR');
  const completedList = entries.filter((e) => e.status === 'COMPLETED');

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="queue" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
              Front Desk Live Board
            </span>
            <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
              Walk-in Queue &amp; Chair Assignment
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="px-4 py-2 rounded-sm bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-md font-semibold shadow-sm"
          >
            {showAdd ? 'Close Form' : '+ Add Walk-in Guest'}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-gutter-xl flex flex-col gap-6">
          {error && (
            <div className="p-3.5 rounded-sm bg-danger-container text-on-danger-container font-body text-body-sm">
              {error}
            </div>
          )}

          {showAdd && (
            <form
              onSubmit={handleAddGuest}
              className="bg-light-surface-card border border-antique-gold/50 rounded-md p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
            >
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold text-royal-text">
                  Guest Name *
                </span>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Sneha Kulkarni"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold text-royal-text">
                  Mobile (10 digits) *
                </span>
                <input
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="9820144112"
                  className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold text-royal-text">
                  Service *
                </span>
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
                <span className="font-label text-label-sm font-semibold text-royal-text">
                  Stylist &amp; Wait (min)
                </span>
                <div className="flex gap-2">
                  <select
                    value={assignedStylistId}
                    onChange={(e) => setAssignedStylistId(e.target.value)}
                    className="flex-1 rounded-sm border border-royal-border bg-admin-bg px-2.5 py-2 font-body text-body-sm"
                  >
                    <option value="">Any Stylist</option>
                    {stylists.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={estimatedWaitMin}
                    onChange={(e) => setEstimatedWaitMin(e.target.value)}
                    className="w-16 rounded-sm border border-royal-border bg-admin-bg px-2 py-2 font-body text-body-sm tabular-nums"
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-sm bg-matte-black text-champagne-gold font-label text-label-md font-semibold hover:bg-royal-text disabled:opacity-60"
              >
                {submitting ? 'Issuing Token...' : 'Issue Token'}
              </button>
            </form>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 rounded-md bg-light-surface-card border border-royal-border animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              {/* Column 1: Waiting */}
              <section className="bg-light-surface-card border border-royal-border rounded-md p-4 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-2 border-b border-royal-border">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-warning" />
                    <h2 className="font-title text-title-md text-royal-text">Waiting Lounge</h2>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm font-semibold tabular-nums">
                    {waitingList.length}
                  </span>
                </div>

                {waitingList.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant py-6 text-center">
                    No guests waiting right now.
                  </p>
                ) : (
                  waitingList.map((entry) => (
                    <article
                      key={entry.id}
                      className="bg-admin-bg border border-royal-border rounded-sm p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-sm bg-matte-black text-champagne-gold font-label text-label-sm font-semibold tabular-nums">
                          {entry.tokenNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm tabular-nums">
                          {entry.estimatedWaitMin}m wait
                        </span>
                      </div>

                      <div>
                        <h3 className="font-title text-title-md text-royal-text">{entry.guestName}</h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {entry.serviceName} · +91 {entry.guestPhone}
                        </p>
                      </div>

                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Assign Stylist
                        </span>
                        <select
                          value={entry.assignedStylist?.id || ''}
                          onChange={(e) =>
                            updateEntry(entry.id, { assignedStylistId: e.target.value })
                          }
                          className="w-full rounded-sm border border-royal-border bg-light-surface-card px-2.5 py-1.5 font-body text-body-sm"
                        >
                          <option value="">Select stylist...</option>
                          {stylists.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.specialty || 'Artist'})
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => updateEntry(entry.id, { status: 'IN_CHAIR' })}
                          className="flex-1 py-1.5 rounded-sm bg-matte-black text-champagne-gold font-label text-label-sm font-semibold"
                        >
                          Seat in Chair
                        </button>
                        <button
                          type="button"
                          onClick={() => updateEntry(entry.id, { status: 'CANCELLED' })}
                          className="px-2.5 py-1.5 rounded-sm border border-royal-border text-light-on-surface-variant font-label text-label-sm hover:text-danger"
                        >
                          Cancel
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </section>

              {/* Column 2: In-Chair */}
              <section className="bg-light-surface-card border border-royal-border rounded-md p-4 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-2 border-b border-royal-border">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-antique-gold" />
                    <h2 className="font-title text-title-md text-royal-text">In Chair · Active</h2>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm font-semibold tabular-nums">
                    {inChairList.length}
                  </span>
                </div>

                {inChairList.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant py-6 text-center">
                    No active walk-in sessions in chair.
                  </p>
                ) : (
                  inChairList.map((entry) => (
                    <article
                      key={entry.id}
                      className="bg-admin-bg border border-antique-gold/50 rounded-sm p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-sm bg-matte-black text-champagne-gold font-label text-label-sm font-semibold tabular-nums">
                          {entry.tokenNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">
                          In Chair
                        </span>
                      </div>
                      <div>
                        <h3 className="font-title text-title-md text-royal-text">{entry.guestName}</h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {entry.serviceName}
                        </p>
                        <p className="font-label text-label-sm text-accent-text mt-1">
                          Stylist: {entry.assignedStylist?.name || 'Assigned at Floor'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateEntry(entry.id, { status: 'COMPLETED' })}
                        className="w-full py-1.5 rounded-sm bg-success text-on-success font-label text-label-sm font-semibold"
                      >
                        Mark Completed &amp; Ready for POS
                      </button>
                    </article>
                  ))
                )}
              </section>

              {/* Column 3: Completed */}
              <section className="bg-light-surface-card border border-royal-border rounded-md p-4 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-2 border-b border-royal-border">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-success" />
                    <h2 className="font-title text-title-md text-royal-text">Completed Today</h2>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm font-semibold tabular-nums">
                    {completedList.length}
                  </span>
                </div>

                {completedList.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant py-6 text-center">
                    Completed walk-ins appear here.
                  </p>
                ) : (
                  completedList.map((entry) => (
                    <article
                      key={entry.id}
                      className="bg-admin-bg border border-royal-border rounded-sm p-4 flex flex-col gap-2 opacity-90"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-sm font-semibold text-royal-text tabular-nums">
                          {entry.tokenNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                          Done
                        </span>
                      </div>
                      <p className="font-title text-title-md text-royal-text">{entry.guestName}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {entry.serviceName} · {entry.assignedStylist?.name || 'Studio'}
                      </p>
                    </article>
                  ))
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
