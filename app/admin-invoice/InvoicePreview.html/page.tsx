'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AdminSidebar from '@/components/AdminSidebar';
import { formatInr } from '@/lib/format';

interface InvoiceData {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string | null;
  subtotalInr: number;
  discountInr: number;
  gstApplied: boolean;
  gstAmountInr: number;
  totalInr: number;
  paymentMethod: string;
  couponCode: string | null;
  affiliateCode: string | null;
  createdAt: string;
  stylist: { name: string } | null;
  items: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPriceInr: number;
    totalInr: number;
  }>;
}

interface SettingsInfo {
  studioName: string;
  address: string;
  phone: string;
  gstNumber: string | null;
  gstPercent: number;
}

function InvoicePreviewContent() {
  const searchParams = useSearchParams();
  const idParam = searchParams.get('id') || '';
  const numberParam = searchParams.get('number') || '';

  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [selected, setSelected] = useState<InvoiceData | null>(null);
  const [settings, setSettings] = useState<SettingsInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInvoice = useCallback(async (id: string, number: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (id) qs.set('id', id);
      if (number) qs.set('number', number);
      const res = await fetch(`/api/admin/invoices?${qs.toString()}`, {
        credentials: 'include',
      });
      const data = (await res.json()) as {
        invoices?: InvoiceData[];
        invoice?: InvoiceData | null;
        settings?: SettingsInfo | null;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Unable to load invoice.');
        return;
      }
      setInvoices(data.invoices || []);
      setSelected(data.invoice || null);
      setSettings(data.settings || null);
    } catch {
      setError('Network error loading invoice.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoice(idParam, numberParam);
  }, [idParam, numberParam, loadInvoice]);

  return (
    <div className="bg-admin-bg text-royal-text font-body min-h-screen flex flex-col lg:flex-row">
      <AdminSidebar activeKey="invoice" />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-card border-b border-royal-border px-4 sm:px-6 lg:px-gutter-xl py-4 flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-accent-text">
              Studio Print Desk
            </span>
            <h1 className="font-headline text-headline-sm sm:text-headline-md text-royal-text">
              Invoice &amp; Thermal Receipt Preview
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {invoices.length > 0 && (
              <select
                aria-label="Select invoice"
                value={selected?.id || ''}
                onChange={(e) => {
                  const found = invoices.find((i) => i.id === e.target.value);
                  if (found) setSelected(found);
                }}
                className="rounded-sm border border-royal-border bg-admin-bg px-3 py-2 font-body text-body-sm"
              >
                {invoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {inv.customerName} ({formatInr(inv.totalInr)})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-sm bg-matte-black text-champagne-gold font-label text-label-md font-semibold"
            >
              Print Invoice
            </button>
            <Link
              href="/admin-pos/POSBilling.html"
              className="px-4 py-2 rounded-sm bg-antique-gold text-matte-black font-label text-label-md font-semibold"
            >
              + New POS Bill
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-gutter-xl">
          {error && (
            <div className="p-4 rounded-sm bg-danger-container text-on-danger-container mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-8 text-center font-body text-body-md text-light-on-surface-variant">
              Loading invoice preview...
            </div>
          ) : !selected ? (
            <div className="p-8 bg-light-surface-card border border-royal-border rounded-md text-center">
              <p className="font-body text-body-md text-light-on-surface-variant">
                No invoices recorded yet. Create a bill in POS Billing to preview it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
              {/* Thermal 80mm Receipt */}
              <section className="xl:col-span-4 flex flex-col items-center gap-2 no-print">
                <span className="font-label text-label-sm uppercase tracking-widest text-accent-text">
                  Thermal 80mm Receipt
                </span>
                <div className="w-full max-w-[320px] bg-light-surface-card border border-royal-border rounded-sm shadow-md p-5 flex flex-col gap-3">
                  <div className="text-center flex flex-col items-center gap-1 pb-3 border-b border-dashed border-royal-border">
                    <img
                      src="/admin-invoice/images/image_1.png"
                      alt="The Queen logo"
                      className="h-12 w-12 object-contain"
                    />
                    <p className="font-royal text-title-md tracking-wider">THE QUEEN</p>
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      SALON &amp; STUDIO · BANDRA WEST
                    </p>
                    <p className="font-label text-label-sm font-semibold mt-1">
                      {selected.gstApplied ? 'TAX INVOICE (GST)' : 'BILL OF SUPPLY (NON-GST)'}
                    </p>
                  </div>

                  <div className="text-label-sm flex flex-col gap-0.5 pb-2 border-b border-dashed border-royal-border tabular-nums">
                    <div className="flex justify-between">
                      <span>Bill No:</span>
                      <strong>{selected.invoiceNumber}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Date:</span>
                      <span>{new Date(selected.createdAt).toLocaleDateString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Client:</span>
                      <span>{selected.customerName}</span>
                    </div>
                    {selected.affiliateCode && (
                      <div className="flex justify-between">
                        <span>Referral:</span>
                        <strong>{selected.affiliateCode}</strong>
                      </div>
                    )}
                  </div>

                  <div className="text-label-sm flex flex-col gap-1.5 pb-2 border-b border-dashed border-royal-border">
                    {selected.items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-2">
                        <span>
                          {item.description} × {item.quantity}
                        </span>
                        <span className="tabular-nums">{formatInr(item.totalInr)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="text-label-sm flex flex-col gap-1 pb-2 border-b border-dashed border-royal-border tabular-nums">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatInr(selected.subtotalInr)}</span>
                    </div>
                    {selected.discountInr > 0 && (
                      <div className="flex justify-between text-on-success-container">
                        <span>Discount {selected.couponCode ? `(${selected.couponCode})` : ''}</span>
                        <span>- {formatInr(selected.discountInr)}</span>
                      </div>
                    )}
                    {selected.gstApplied && (
                      <div className="flex justify-between">
                        <span>GST</span>
                        <span>{formatInr(selected.gstAmountInr)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-body-md pt-1">
                      <span>Grand Total</span>
                      <span>{formatInr(selected.totalInr)}</span>
                    </div>
                  </div>

                  <p className="text-center font-label text-label-sm text-light-on-surface-variant">
                    Paid via {selected.paymentMethod} · Thank you!
                  </p>
                </div>
              </section>

              {/* A4 Professional Invoice */}
              <section className="xl:col-span-8 flex flex-col gap-2">
                <span className="font-label text-label-sm uppercase tracking-widest text-accent-text no-print">
                  A4 Professional Invoice ({selected.gstApplied ? 'GST Tax Invoice' : 'Bill of Supply — Non-GST'})
                </span>
                <div className="bg-light-surface-card border border-royal-border rounded-sm shadow-md p-6 sm:p-10 flex flex-col gap-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-antique-gold/50">
                    <div className="flex items-center gap-4">
                      <img
                        src="/admin-invoice/images/image_2.png"
                        alt="The Queen emblem"
                        className="h-14 w-14 object-contain rounded-sm border border-royal-border"
                      />
                      <div>
                        <p className="font-royal text-title-lg tracking-wider text-royal-text">
                          {settings?.studioName || 'THE QUEEN — SIGNATURE STUDIO'}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {settings?.address || '14th Road, Pali Hill, Bandra West, Mumbai'}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {settings?.phone || '+91 98204 51290'}
                          {selected.gstApplied && settings?.gstNumber
                            ? ` · GSTIN: ${settings.gstNumber}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="inline-block px-3 py-1 rounded-sm bg-matte-black text-champagne-gold font-label text-label-sm font-semibold">
                        {selected.gstApplied ? 'TAX INVOICE' : 'BILL OF SUPPLY (NON-GST)'}
                      </span>
                      <p className="font-title text-title-lg text-royal-text mt-2 tabular-nums">
                        {selected.invoiceNumber}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {new Date(selected.createdAt).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-admin-bg p-4 rounded-sm border border-royal-border">
                    <div>
                      <p className="font-label text-label-sm uppercase text-light-on-surface-variant">
                        Billed To
                      </p>
                      <p className="font-title text-title-md text-royal-text mt-0.5">
                        {selected.customerName}
                      </p>
                      {selected.customerPhone && (
                        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                          +91 {selected.customerPhone}
                        </p>
                      )}
                    </div>
                    <div className="sm:text-right">
                      <p className="font-label text-label-sm uppercase text-light-on-surface-variant">
                        Attending Artist &amp; Mode
                      </p>
                      <p className="font-title text-title-md text-royal-text mt-0.5">
                        {selected.stylist?.name || 'Studio Specialist'}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Payment: {selected.paymentMethod}
                        {selected.affiliateCode ? ` · Referral: ${selected.affiliateCode}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-royal-border font-label text-label-sm uppercase text-light-on-surface-variant">
                          <th className="py-2.5 pr-4">Service / Package Description</th>
                          <th className="py-2.5 px-3 text-right">Qty</th>
                          <th className="py-2.5 px-3 text-right">Rate</th>
                          <th className="py-2.5 pl-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-royal-border font-body text-body-md">
                        {selected.items.map((item) => (
                          <tr key={item.id}>
                            <td className="py-3 pr-4 font-medium text-royal-text">
                              {item.description}
                            </td>
                            <td className="py-3 px-3 text-right tabular-nums">{item.quantity}</td>
                            <td className="py-3 px-3 text-right tabular-nums">
                              {formatInr(item.unitPriceInr)}
                            </td>
                            <td className="py-3 pl-3 text-right font-semibold tabular-nums">
                              {formatInr(item.totalInr)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 pt-4 border-t border-royal-border font-label text-label-md tabular-nums">
                    <div className="w-full max-w-xs flex justify-between">
                      <span className="text-light-on-surface-variant">Subtotal</span>
                      <span>{formatInr(selected.subtotalInr)}</span>
                    </div>
                    {selected.discountInr > 0 && (
                      <div className="w-full max-w-xs flex justify-between text-on-success-container">
                        <span>Discount {selected.couponCode ? `(${selected.couponCode})` : ''}</span>
                        <span>- {formatInr(selected.discountInr)}</span>
                      </div>
                    )}
                    {selected.gstApplied && (
                      <div className="w-full max-w-xs flex justify-between">
                        <span className="text-light-on-surface-variant">
                          GST ({settings?.gstPercent ?? 18}%)
                        </span>
                        <span>{formatInr(selected.gstAmountInr)}</span>
                      </div>
                    )}
                    <div className="w-full max-w-xs flex justify-between font-title text-title-lg text-royal-text pt-2 border-t border-antique-gold/40">
                      <span>Grand Total</span>
                      <span>{formatInr(selected.totalInr)}</span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function InvoicePreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-admin-bg flex items-center justify-center font-body text-body-md text-light-on-surface-variant">
          Loading invoice...
        </div>
      }
    >
      <InvoicePreviewContent />
    </Suspense>
  );
}
