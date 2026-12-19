'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { formatDuration, formatInr } from '@/lib/format';

interface ServiceOption {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceInr: number;
  categoryName: string;
}

interface PackageOption {
  id: string;
  name: string;
  description: string;
  packagePriceInr: number;
  totalSittings: number;
}

interface StylistOption {
  id: string;
  name: string;
  specialty: string | null;
}

interface Props {
  services: ServiceOption[];
  packages: PackageOption[];
  stylists: StylistOption[];
  initialServiceId: string;
  initialServiceIds?: string[];
  initialPackageId: string;
  initialStylistId: string;
  initialDate: string;
  minDate?: string;
  initialRef: string;
}

const TIME_SLOTS = [
  '10:00 AM',
  '11:30 AM',
  '01:00 PM',
  '02:30 PM',
  '04:00 PM',
  '05:30 PM',
  '07:00 PM',
];

function combineDateAndSlot(dateStr: string, slot: string): string {
  const match = slot.match(/(\d+):(\d+)\s+(AM|PM)/i);
  let hours = 11;
  let minutes = 30;
  if (match) {
    hours = Number(match[1]);
    minutes = Number(match[2]);
    const period = match[3].toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
  }
  const base = dateStr || '2026-12-20';
  return `${base}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
}

export default function BookingClient({
  services,
  packages,
  stylists,
  initialServiceId,
  initialServiceIds = [],
  initialPackageId,
  initialStylistId,
  initialDate,
  minDate,
  initialRef,
}: Props) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [step, setStep] = useState(1);
  const [bookingType, setBookingType] = useState<'service' | 'package'>(
    initialPackageId ? 'package' : 'service'
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() => {
    const validFromList = initialServiceIds.filter((id) => services.some((s) => s.id === id));
    if (validFromList.length > 0) return validFromList;
    if (initialServiceId && services.some((s) => s.id === initialServiceId)) {
      return [initialServiceId];
    }
    return services[0]?.id ? [services[0].id] : [];
  });
  const [packageId, setPackageId] = useState(
    initialPackageId && packages.some((p) => p.id === initialPackageId)
      ? initialPackageId
      : packages[0]?.id || ''
  );
  const [stylistId, setStylistId] = useState(initialStylistId || '');
  const [date, setDate] = useState(initialDate || '2026-12-20');
  const [timeSlot, setTimeSlot] = useState('11:30 AM');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [affiliateCode, setAffiliateCode] = useState(initialRef || '');
  const [notes, setNotes] = useState('');
  const [discountInr, setDiscountInr] = useState(0);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    bookingCode: string;
    totalInr: number;
    scheduledAt: string;
  } | null>(null);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );
  const selectedPackage = useMemo(
    () => packages.find((p) => p.id === packageId) || null,
    [packages, packageId]
  );
  const selectedStylist = useMemo(
    () => stylists.find((s) => s.id === stylistId) || null,
    [stylists, stylistId]
  );

  const basePrice =
    bookingType === 'package'
      ? selectedPackage?.packagePriceInr ?? 0
      : selectedServices.reduce((sum, s) => sum + s.priceInr, 0);

  const duration =
    bookingType === 'package'
      ? 90
      : selectedServices.length > 0
        ? selectedServices.reduce((sum, s) => sum + s.durationMinutes, 0)
        : 60;

  const totalPayable = Math.max(0, basePrice - discountInr);

  function goToStep(nextStep: number) {
    setError(null);
    setStep(nextStep);
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && panelRef.current) {
      panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function toggleService(id: string) {
    setDiscountInr(0);
    setCouponMsg(null);
    setSelectedServiceIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  }

  async function applyCoupon() {
    setCouponMsg(null);
    if (!couponCode.trim()) return;
    try {
      const res = await fetch('/api/public/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, subtotalInr: basePrice }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDiscountInr(0);
        setCouponMsg(data.error || 'Coupon not valid.');
      } else {
        setDiscountInr(data.discountInr || 0);
        setCouponMsg(`${data.code} applied (-${formatInr(data.discountInr)})`);
      }
    } catch {
      setCouponMsg('Unable to validate coupon.');
    }
  }

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (bookingType === 'service' && selectedServiceIds.length === 0) {
      setError('Please select at least one service ritual.');
      goToStep(1);
      return;
    }
    if (bookingType === 'package' && !packageId) {
      setError('Please select a luxury package.');
      goToStep(1);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        credentials: 'include',
        body: JSON.stringify({
          serviceId: bookingType === 'service' ? selectedServiceIds[0] : null,
          serviceIds: bookingType === 'service' ? selectedServiceIds : [],
          packageId: bookingType === 'package' ? packageId : null,
          stylistId: stylistId || null,
          scheduledAt: combineDateAndSlot(date, timeSlot),
          customerName,
          customerPhone,
          customerEmail,
          couponCode: discountInr > 0 ? couponCode : null,
          affiliateCode: affiliateCode.trim() || null,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to confirm booking.');
      } else {
        setConfirmedBooking({
          bookingCode: data.appointment.bookingCode,
          totalInr: data.appointment.totalInr,
          scheduledAt: data.appointment.scheduledAt,
        });
      }
    } catch {
      setError('Network error while confirming appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedBooking) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-gutter-xl py-10 sm:py-16">
        <div className="bg-light-surface-card border border-warm-border rounded-lg p-5 sm:p-gutter-xl shadow-md text-center flex flex-col items-center gap-gutter-md">
          <span className="w-14 h-14 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              verified
            </span>
          </span>
          <span className="font-label text-label-md uppercase tracking-widest text-accent-text">
            Suite Reserved
          </span>
          <h1 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface">
            Appointment Confirmed
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-lg">
            Your private suite at The Queen — Bandra West is confirmed for{' '}
            <strong className="text-light-on-surface">
              {date} · {timeSlot}
            </strong>
            . Reference code:{' '}
            <strong className="text-accent-text tabular-nums">
              {confirmedBooking.bookingCode}
            </strong>
          </p>
          <div className="px-4 py-2 rounded bg-light-surface-container font-title text-title-md tabular-nums">
            Total Payable at Studio: {formatInr(confirmedBooking.totalInr)}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-gutter-md mt-4">
            <Link
              href="/login/CustomerLogin.html"
              className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
            >
              Sign In to Track Booking
            </Link>
            <Link
              href="/home/Home.html"
              className="px-gutter-lg py-2.5 rounded border border-warm-border text-light-on-surface font-label text-label-lg hover:border-accent"
            >
              Return Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-gutter-xl py-8 sm:py-12">
      <div className="mb-6 sm:mb-8">
        <span className="font-label text-label-md uppercase tracking-wider text-accent-text">
          Unhurried Suite Reservation
        </span>
        <h1 className="font-headline text-headline-lg text-light-on-surface mt-1">
          Reserve Your Suite
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-gutter-xl items-start">
        {/* Stepper Sidebar (Compact 2x2 / 4-col bar on mobile, vertical rail on desktop) */}
        <aside className="lg:col-span-3 bg-light-surface-card border border-warm-border rounded p-3 sm:p-gutter-md grid grid-cols-2 sm:grid-cols-4 lg:flex lg:flex-col gap-1.5">
          {[
            { num: 1, label: '1. Select Ritual', icon: 'spa' },
            { num: 2, label: '2. Choose Stylist', icon: 'person' },
            { num: 3, label: '3. Date & Time', icon: 'calendar_month' },
            { num: 4, label: '4. Guest Details', icon: 'verified_user' },
          ].map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => goToStep(item.num)}
              className={
                step === item.num
                  ? 'flex items-center gap-2 p-2.5 rounded bg-accent-container text-on-accent-container text-left font-label text-label-sm sm:text-label-md transition-colors cursor-pointer touch-manipulation border border-accent/40'
                  : 'flex items-center gap-2 p-2.5 rounded hover:bg-light-surface-container text-light-on-surface-variant text-left font-label text-label-sm sm:text-label-md transition-colors cursor-pointer touch-manipulation'
              }
            >
              <span className="material-symbols-outlined text-body-lg shrink-0" aria-hidden="true">
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </aside>

        {/* Main Step Panels */}
        <div
          ref={panelRef}
          className="lg:col-span-5 bg-light-surface-card border border-warm-border rounded p-4 sm:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg scroll-mt-24"
        >
          {error && (
            <div className="rounded border border-error/30 bg-error-container px-3.5 py-2.5 text-on-error-container font-body text-body-sm">
              {error}
            </div>
          )}

          {step === 1 && (
            <section className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-2 rounded bg-light-surface-container p-1 border border-warm-border">
                <button
                  type="button"
                  onClick={() => {
                    setBookingType('service');
                    setDiscountInr(0);
                    setCouponMsg(null);
                  }}
                  className={`py-2 rounded-sm font-label text-label-md cursor-pointer touch-manipulation transition-colors ${
                    bookingType === 'service'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  Single Ritual
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBookingType('package');
                    setDiscountInr(0);
                    setCouponMsg(null);
                  }}
                  className={`py-2 rounded-sm font-label text-label-md cursor-pointer touch-manipulation transition-colors ${
                    bookingType === 'package'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  Luxury Package
                </button>
              </div>

              {bookingType === 'service' ? (
                <>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Tap to select one or more rituals ({selectedServices.length} selected):
                  </p>
                  <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
                    {services.map((svc) => {
                      const isSelected = selectedServiceIds.includes(svc.id);
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => toggleService(svc.id)}
                          className={
                            isSelected
                              ? 'p-gutter-md rounded border-2 border-accent bg-accent-container/40 text-left flex items-center justify-between gap-2 cursor-pointer touch-manipulation'
                              : 'p-gutter-md rounded border border-warm-border bg-light-surface-card hover:border-accent text-left flex items-center justify-between gap-2 cursor-pointer touch-manipulation'
                          }
                        >
                          <div>
                            <p className="font-title text-title-md text-light-on-surface">
                              {svc.name}
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              {svc.categoryName} · {formatDuration(svc.durationMinutes)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-title text-title-md tabular-nums">
                              {formatInr(svc.priceInr)}
                            </span>
                            {isSelected && (
                              <span
                                className="material-symbols-outlined text-accent-text text-title-md"
                                aria-hidden="true"
                              >
                                check_circle
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
                  {packages.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => {
                        setPackageId(pkg.id);
                        setDiscountInr(0);
                        setCouponMsg(null);
                      }}
                      className={
                        packageId === pkg.id
                          ? 'p-gutter-md rounded border-2 border-accent bg-accent-container/40 text-left flex items-center justify-between gap-2 cursor-pointer touch-manipulation'
                          : 'p-gutter-md rounded border border-warm-border bg-light-surface-card hover:border-accent text-left flex items-center justify-between gap-2 cursor-pointer touch-manipulation'
                      }
                    >
                      <div>
                        <p className="font-title text-title-md text-light-on-surface">{pkg.name}</p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {pkg.totalSittings} Sittings
                        </p>
                      </div>
                      <span className="font-title text-title-md tabular-nums">
                        {formatInr(pkg.packagePriceInr)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer touch-manipulation"
                >
                  Continue to Stylist
                </button>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Choose Your Specialist
              </h2>
              <button
                type="button"
                onClick={() => setStylistId('')}
                className={
                  stylistId === ''
                    ? 'p-gutter-md rounded border-2 border-accent bg-accent-container/40 text-left flex items-center gap-gutter-md cursor-pointer touch-manipulation'
                    : 'p-gutter-md rounded border border-warm-border bg-light-surface-card hover:border-accent text-left flex items-center gap-gutter-md cursor-pointer touch-manipulation'
                }
              >
                <span className="material-symbols-outlined text-accent-text" aria-hidden="true">
                  auto_awesome
                </span>
                <div>
                  <p className="font-title text-title-md text-light-on-surface">
                    Any Available Specialist
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Fastest suite allocation for your preferred slot
                  </p>
                </div>
              </button>

              {stylists.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStylistId(s.id)}
                  className={
                    stylistId === s.id
                      ? 'p-gutter-md rounded border-2 border-accent bg-accent-container/40 text-left flex items-center gap-gutter-md cursor-pointer touch-manipulation'
                      : 'p-gutter-md rounded border border-warm-border bg-light-surface-card hover:border-accent text-left flex items-center gap-gutter-md cursor-pointer touch-manipulation'
                  }
                >
                  <div className="w-10 h-10 rounded-full bg-matte-black text-champagne-gold flex items-center justify-center font-royal text-title-md shrink-0">
                    {s.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-title text-title-md text-light-on-surface">{s.name}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {s.specialty || 'Senior Studio Specialist'}
                    </p>
                  </div>
                </button>
              ))}

              <div className="flex items-center justify-between pt-2 gap-3">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="px-gutter-md py-2.5 rounded border border-warm-border font-label text-label-lg hover:border-accent cursor-pointer touch-manipulation"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer touch-manipulation"
                >
                  Choose Date &amp; Time
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Select Date &amp; Slot
              </h2>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">
                  Preferred Date
                </span>
                <input
                  type="date"
                  min={minDate}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md"
                />
              </label>

              <div className="flex flex-col gap-2">
                <span className="font-label text-label-md text-light-on-surface">
                  Available Time Slots
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={
                        timeSlot === slot
                          ? 'py-2.5 px-3 rounded border-2 border-accent bg-accent-container text-on-accent-container font-label text-label-md cursor-pointer touch-manipulation'
                          : 'py-2.5 px-3 rounded border border-warm-border bg-light-surface-card font-label text-label-md hover:border-accent cursor-pointer touch-manipulation'
                      }
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 gap-3">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="px-gutter-md py-2.5 rounded border border-warm-border font-label text-label-lg hover:border-accent cursor-pointer touch-manipulation"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(4)}
                  className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer touch-manipulation"
                >
                  Enter Guest Details
                </button>
              </div>
            </section>
          )}

          {step === 4 && (
            <form onSubmit={handleConfirmBooking} className="flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Guest Details &amp; Privileges
              </h2>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">Full Name</span>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ananya Verma"
                  className="rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">
                  10-Digit Mobile Number
                </span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9820451291"
                  className="rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">
                  Email (Optional)
                </span>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="guest@example.in"
                  className="rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">
                    Privilege Coupon
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="QUEEN10"
                      className="w-full rounded border border-warm-border bg-light-surface px-3 py-2 font-body text-body-sm uppercase"
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      className="px-3 py-2 rounded border border-warm-border font-label text-label-md hover:border-accent cursor-pointer touch-manipulation"
                    >
                      Apply
                    </button>
                  </div>
                  {couponMsg && (
                    <span className="font-body text-body-sm text-accent-text">{couponMsg}</span>
                  )}
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">
                    Referral Code (Optional)
                  </span>
                  <input
                    type="text"
                    value={affiliateCode}
                    onChange={(e) => setAffiliateCode(e.target.value.toUpperCase())}
                    placeholder="RHEA15"
                    className="rounded border border-warm-border bg-light-surface px-3 py-2 font-body text-body-sm uppercase"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">
                  Notes / Skin Sensitivities
                </span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any preferences for your stylist..."
                  className="rounded border border-warm-border bg-light-surface px-3 py-2 font-body text-body-sm"
                />
              </label>

              <div className="flex items-center justify-between pt-2 gap-3">
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="px-gutter-md py-2.5 rounded border border-warm-border font-label text-label-lg hover:border-accent cursor-pointer touch-manipulation"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-gutter-xl py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary disabled:opacity-60 cursor-pointer touch-manipulation"
                >
                  {submitting ? 'Reserving...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Sticky Booking Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-28">
          <div className="bg-light-surface-card border border-warm-border rounded p-gutter-lg shadow-md flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-warm-border">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Booking Summary
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                Suite Available
              </span>
            </div>

            {bookingType === 'package' ? (
              <div className="flex items-center justify-between text-body-md gap-2">
                <span className="text-light-on-surface font-medium">
                  {selectedPackage?.name || 'Select Package'}
                </span>
                <span className="font-title text-title-md tabular-nums">
                  {formatInr(basePrice)}
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 text-body-md">
                {selectedServices.length > 0 ? (
                  selectedServices.map((svc) => (
                    <div key={svc.id} className="flex items-center justify-between gap-2">
                      <span className="text-light-on-surface font-medium">{svc.name}</span>
                      <span className="font-title text-title-md tabular-nums shrink-0">
                        {formatInr(svc.priceInr)}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-light-on-surface-variant">Select Service</span>
                    <span className="font-title text-title-md tabular-nums">{formatInr(0)}</span>
                  </div>
                )}
              </div>
            )}

            <div className="py-gutter-sm border-y border-warm-border flex flex-col gap-gutter-xs text-body-sm text-light-on-surface-variant">
              <div className="flex items-center justify-between">
                <span>Stylist</span>
                <span className="font-label text-label-md text-light-on-surface">
                  {selectedStylist?.name || 'Any Available Specialist'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Date &amp; Time</span>
                <span className="font-label text-label-md text-light-on-surface tabular-nums">
                  {date} · {timeSlot}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Duration</span>
                <span className="font-label text-label-md text-light-on-surface tabular-nums">
                  {formatDuration(duration)}
                </span>
              </div>
              {discountInr > 0 && (
                <div className="flex items-center justify-between text-on-success-container">
                  <span>Privilege Discount</span>
                  <span className="font-label text-label-md tabular-nums">
                    -{formatInr(discountInr)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className="font-title text-title-md text-light-on-surface">Total Payable</span>
              <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
                {formatInr(totalPayable)}
              </span>
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant">
              Free rescheduling up to 6 hours before your appointment.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
