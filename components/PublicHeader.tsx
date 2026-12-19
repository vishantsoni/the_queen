'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface PublicHeaderProps {
  activePath?: string;
}

interface SessionUser {
  id: string;
  name: string;
  role: string;
  homePath?: string;
}

export default function PublicHeader({ activePath = '' }: PublicHeaderProps) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.user) setUser(d.user);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const navItems = [
    { label: 'Services', href: '/services/ServicesRateCard.html', key: 'services' },
    { label: 'Packages', href: '/packages/Packages.html', key: 'packages' },
    { label: 'Gallery', href: '/home/Home.html#gallery', key: 'gallery' },
    { label: 'Reviews', href: '/reviews/Reviews.html', key: 'reviews' },
    { label: 'Affiliate', href: '/affiliate/AffiliateLanding.html', key: 'affiliate' },
    { label: 'Careers', href: '/careers/Careers.html', key: 'careers' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-light-surface-card border-b border-warm-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-gutter-lg">
          <Link href="/home/Home.html" className="flex items-center gap-2 sm:gap-gutter-sm shrink-0">
            <img
              src="/home/images/image_8.png"
              alt="The Queen Salon & Studio logo"
              className="h-10 w-10 sm:h-14 sm:w-14 object-contain rounded-sm"
            />
            <div className="flex flex-col">
              <span className="font-headline text-title-md sm:text-title-lg text-light-on-surface leading-tight whitespace-nowrap">
                The Queen
              </span>
              <span className="font-label text-[11px] sm:text-label-sm text-accent-text tracking-wide whitespace-nowrap">
                Salon &amp; Studio
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-gutter-lg">
            {navItems.map((item) => {
              const isActive = activePath === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`font-label text-label-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-light-on-surface underline decoration-accent underline-offset-8'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-gutter-md shrink-0">
            {user ? (
              <Link
                href={user.homePath || '/profile/CustomerDashboard.html'}
                className="hidden sm:inline-flex items-center justify-center gap-1.5 px-gutter-md py-2 rounded border border-warm-border bg-light-surface-card text-light-on-surface font-label text-label-lg hover:border-accent transition-colors whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-body-md text-accent-text" aria-hidden="true">
                  person
                </span>
                <span>{user.name.split(' ')[0]}</span>
              </Link>
            ) : (
              <Link
                href="/login/CustomerLogin.html"
                className="hidden sm:inline-flex items-center justify-center px-gutter-md py-2 rounded border border-warm-border bg-light-surface-card text-light-on-surface font-label text-label-lg hover:border-accent transition-colors whitespace-nowrap"
              >
                Login
              </Link>
            )}
            <Link
              href="/booking/AppointmentBooking.html"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:px-gutter-lg sm:py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md sm:text-label-lg shadow-sm hover:bg-light-secondary transition-colors whitespace-nowrap"
            >
              <span className="sm:hidden">Book</span>
              <span className="hidden sm:inline">Book Appointment</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="public-mobile-drawer"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-warm-border bg-light-surface-card text-light-on-surface hover:border-accent cursor-pointer touch-manipulation"
            >
              {mobileOpen ? (
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Fixed Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="public-mobile-drawer"
          className="fixed inset-0 z-50 lg:hidden flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div
            className="fixed inset-0 bg-matte-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-full bg-light-surface-card border-b border-warm-border shadow-2xl flex flex-col max-h-[88vh] overflow-y-auto">
            <div className="px-4 h-16 flex items-center justify-between border-b border-warm-border">
              <Link
                href="/home/Home.html"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2"
              >
                <img
                  src="/home/images/image_8.png"
                  alt="The Queen Salon & Studio logo"
                  className="h-10 w-10 object-contain rounded-sm"
                />
                <div className="flex flex-col">
                  <span className="font-headline text-title-md text-light-on-surface leading-tight">
                    The Queen
                  </span>
                  <span className="font-label text-[11px] text-accent-text tracking-wide">
                    Salon &amp; Studio
                  </span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex items-center justify-center w-10 h-10 rounded border border-warm-border text-light-on-surface cursor-pointer touch-manipulation"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <nav className="px-4 py-4 flex flex-col gap-1">
              <Link
                href="/home/Home.html"
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-3 rounded font-label text-label-lg ${
                  activePath === 'home'
                    ? 'bg-light-surface-container text-accent-text font-semibold'
                    : 'text-light-on-surface hover:bg-light-surface'
                }`}
              >
                Home
              </Link>
              {navItems.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-3 rounded font-label text-label-lg ${
                    activePath === item.key
                      ? 'bg-light-surface-container text-accent-text font-semibold'
                      : 'text-light-on-surface hover:bg-light-surface'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="px-4 pb-6 pt-3 border-t border-warm-border flex flex-col gap-2.5">
              <Link
                href={user ? user.homePath || '/profile/CustomerDashboard.html' : '/login/CustomerLogin.html'}
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 px-4 rounded border border-warm-border text-center font-label text-label-lg text-light-on-surface"
              >
                {user ? `My Portal (${user.name})` : 'Login / Staff Portal'}
              </Link>
              <Link
                href="/booking/AppointmentBooking.html"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 px-4 rounded bg-light-primary text-light-on-primary text-center font-label text-label-lg font-semibold"
              >
                Book Appointment
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
