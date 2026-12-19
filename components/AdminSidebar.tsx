'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface AdminSidebarProps {
  activeKey: string;
}

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', href: '/admin-dashboard/AnalyticsDashboard.html' },
  { key: 'queue', label: 'Walk-in Queue', icon: 'groups', href: '/admin-queue/WalkInQueue.html' },
  { key: 'calendar', label: 'Calendar', icon: 'calendar_month', href: '/admin-calendar/AppointmentCalendar.html' },
  { key: 'pos', label: 'POS Billing', icon: 'point_of_sale', href: '/admin-pos/POSBilling.html' },
  { key: 'invoice', label: 'Invoices', icon: 'receipt_long', href: '/admin-invoice/InvoicePreview.html' },
  { key: 'services', label: 'Services', icon: 'spa', href: '/admin-services/ServicesManager.html' },
  { key: 'packages', label: 'Packages', icon: 'loyalty', href: '/admin-packages/PackageBuilder.html' },
  { key: 'users', label: 'Users & Clients', icon: 'group', href: '/admin-users/UsersDirectory.html' },
  { key: 'staff', label: 'Staff & Sales', icon: 'badge', href: '/admin-staff/StaffSalesReport.html' },
  { key: 'offers', label: 'Offers & Coupons', icon: 'sell', href: '/admin-offers/OffersAffiliatesManager.html' },
  { key: 'cms', label: 'Website CMS', icon: 'web', href: '/admin-cms/WebsiteCMS.html' },
];

export default function AdminSidebar({ activeKey }: AdminSidebarProps) {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    router.push('/login/CustomerLogin.html');
    router.refresh();
  }

  return (
    <>
      <div className="lg:hidden sticky top-0 z-40 bg-matte-black text-ivory-text px-4 py-3 flex items-center justify-between border-b border-antique-gold/25 no-print">
        <div className="flex items-center gap-2.5">
          <img
            src="/admin-dashboard/images/image_1.png"
            alt="The Queen logo"
            className="h-9 w-9 object-contain rounded-sm border border-antique-gold/40"
          />
          <div>
            <p className="font-royal text-label-lg text-champagne-gold tracking-wider">THE QUEEN</p>
            <p className="font-label text-label-sm text-ivory-text/70">{user?.role || 'Studio Admin'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close admin menu' : 'Open admin menu'}
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center w-10 h-10 rounded-sm border border-antique-gold/30 text-champagne-gold cursor-pointer touch-manipulation"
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

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col no-print" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-matte-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 bg-matte-black text-ivory-text px-3 py-4 border-b border-antique-gold/35 flex flex-col gap-1 max-h-[85vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-2 pb-3 mb-1 border-b border-antique-gold/20">
              <span className="font-royal text-title-md text-champagne-gold">Studio Admin Menu</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close admin menu"
                className="p-2 text-champagne-gold"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-sm font-label text-label-md ${
                  activeKey === item.key
                    ? 'bg-champagne-gold/15 text-champagne-gold border-l-2 border-champagne-gold font-semibold'
                    : 'text-ivory-text/75 hover:text-ivory-text'
                }`}
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            ))}
            <Link
              href="/home/Home.html"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-sm text-ivory-text/75 hover:text-ivory-text font-label text-label-md"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                storefront
              </span>
              <span>View Public Site</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex items-center gap-2 px-3 py-2.5 text-left font-label text-label-md text-champagne-gold border-t border-antique-gold/20 pt-3"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                logout
              </span>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      <aside className="w-64 shrink-0 bg-matte-black text-ivory-text min-h-screen hidden lg:flex flex-col border-r border-antique-gold/25 no-print">
        <div className="px-5 py-5 border-b border-antique-gold/20 flex items-center gap-3">
          <img
            src="/admin-dashboard/images/image_1.png"
            alt="The Queen logo"
            className="h-11 w-11 object-contain rounded-sm border border-antique-gold/40"
          />
          <div>
            <p className="font-royal text-title-md text-champagne-gold leading-tight tracking-wider">
              THE QUEEN
            </p>
            <p className="font-label text-label-sm text-ivory-text/70">
              {user ? user.role.replace('_', ' ') : 'Studio Admin'}
            </p>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeKey === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={
                  active
                    ? 'flex items-center gap-3 px-3 py-2.5 rounded-sm bg-champagne-gold/15 text-champagne-gold border-l-2 border-champagne-gold font-label text-label-md font-semibold'
                    : 'flex items-center gap-3 px-3 py-2.5 rounded-sm text-ivory-text/75 hover:text-ivory-text hover:bg-light-surface-card/5 font-label text-label-md transition-colors'
                }
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/home/Home.html"
            className="mt-2 flex items-center gap-3 px-3 py-2.5 rounded-sm text-ivory-text/75 hover:text-ivory-text hover:bg-light-surface-card/5 font-label text-label-md transition-colors"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              storefront
            </span>
            <span>View Public Site</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-antique-gold/20 flex flex-col gap-2">
          <div className="text-ivory-text/70 font-label text-label-sm flex items-center justify-between">
            <span>{user?.name || 'Bandra West Suite'}</span>
            <span className="w-2 h-2 rounded-full bg-success" />
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm border border-antique-gold/30 text-champagne-gold hover:bg-champagne-gold/10 font-label text-label-sm transition-colors"
          >
            <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
              logout
            </span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
