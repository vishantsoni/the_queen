import React from 'react';
import Link from 'next/link';

interface PublicFooterProps {
  phone?: string;
  email?: string;
  address?: string;
  hours?: string;
  whatsappNumber?: string;
}

export default function PublicFooter({
  phone = '+91 98204 51290',
  email = 'concierge@thequeenstudio.in',
  address = '14th Road, Pali Hill, Bandra West, Mumbai, Maharashtra 400050',
  hours = 'Tue – Sun: 10:00 AM – 8:30 PM',
  whatsappNumber = '919820451290',
}: PublicFooterProps) {
  return (
    <>
      <footer id="affiliate" className="bg-light-surface-card border-t border-warm-border pt-10 sm:pt-14 pb-24 mt-auto">
        <div id="careers" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-gutter-xl">
          <div className="md:col-span-4 flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <img
                src="/home/images/image_8.png"
                alt="The Queen Salon & Studio logo"
                className="h-14 w-14 object-contain rounded-sm"
              />
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-light-on-surface leading-tight">
                  The Queen
                </span>
                <span className="font-label text-label-sm text-accent-text tracking-wide">
                  Salon &amp; Studio · by Bhoomika Sharma
                </span>
              </div>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Modern luxury beauty, bridal artistry, and clinical skin rituals in the heart of Bandra West.
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-2">
              {phone} · {email}
            </p>
          </div>

          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-light-on-surface">Visit &amp; Hours</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">{address}</p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {hours}
              <br />
              Monday: Closed for Atelier Training
            </p>
          </div>

          <div className="md:col-span-2 flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-light-on-surface">Explore</h3>
            <Link
              href="/services/ServicesRateCard.html"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Services &amp; Rate Card
            </Link>
            <Link
              href="/packages/Packages.html"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Luxury Packages
            </Link>
            <Link
              href="/booking/AppointmentBooking.html"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Book Appointment
            </Link>
            <Link
              href="/reviews/Reviews.html"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Client Reviews
            </Link>
            <Link
              href="/affiliate/AffiliateLanding.html"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Affiliate Program
            </Link>
            <Link
              href="/careers/Careers.html"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Careers
            </Link>
          </div>

          <div className="md:col-span-3">
            <div className="rounded border border-warm-border bg-light-surface-container p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface flex items-center gap-1">
                  <span className="material-symbols-outlined text-accent-text text-title-md" aria-hidden="true">
                    location_on
                  </span>
                  <span>Pali Hill, Bandra West</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                  Valet Available
                </span>
              </div>
              <div className="h-24 rounded-sm bg-light-surface border border-warm-border flex items-center justify-center relative overflow-hidden">
                <div className="text-center">
                  <span className="material-symbols-outlined text-headline-md text-accent-text" aria-hidden="true">
                    map
                  </span>
                  <p className="font-body text-body-sm text-light-on-surface-variant">19.0607° N, 72.8295° E</p>
                </div>
              </div>
              <Link
                href="/booking/AppointmentBooking.html"
                className="font-label text-label-md text-accent-text hover:underline inline-flex items-center gap-1"
              >
                <span>Reserve Your Suite</span>
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  open_in_new
                </span>
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <a
        href={`https://wa.me/${whatsappNumber}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 sm:px-gutter-md sm:py-3 rounded-full bg-success text-on-success font-label text-label-md sm:text-label-lg shadow-lg hover:opacity-95 transition-opacity"
      >
        <span className="material-symbols-outlined text-title-md sm:text-title-lg" aria-hidden="true">
          chat
        </span>
        <span className="sm:hidden">WhatsApp</span>
        <span className="hidden sm:inline">WhatsApp Concierge</span>
      </a>
    </>
  );
}
