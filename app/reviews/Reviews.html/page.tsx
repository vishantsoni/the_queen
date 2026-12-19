import React from 'react';
import { prisma } from '@/lib/prisma';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import ReviewsClient from '@/components/ReviewsClient';

import { DEFAULT_REVIEWS, DEFAULT_SITE_SETTINGS } from '@/lib/default-catalog';

export const dynamic = 'force-dynamic';

export default async function ReviewsPage() {
  let reviews: Array<{
    id: string;
    authorName: string;
    serviceName: string;
    rating: number;
    comment: string;
    isVerifiedVisit: boolean;
    createdAt: string;
  }> = DEFAULT_REVIEWS;
  let settings: typeof DEFAULT_SITE_SETTINGS | null = DEFAULT_SITE_SETTINGS;

  if (process.env.DATABASE_URL?.trim()) {
    try {
      const [rows, st] = await Promise.all([
        prisma.review.findMany({
          where: { isApproved: true },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.siteSetting.findUnique({ where: { id: 'default' } }),
      ]);
      if (rows.length > 0) {
        reviews = rows.map((r) => ({
          id: r.id,
          authorName: r.authorName,
          serviceName: r.serviceName,
          rating: r.rating,
          comment: r.comment,
          isVerifiedVisit: r.isVerifiedVisit,
          createdAt: r.createdAt.toISOString(),
        }));
      }
      if (st) settings = st;
    } catch (error) {
      console.error('Reviews page DB warning:', error);
    }
  }

  return (
    <div className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col">
      <PublicHeader activePath="reviews" />
      <ReviewsClient initialReviews={reviews} />
      <PublicFooter
        phone={settings?.phone}
        email={settings?.email}
        address={settings?.address}
        hours={settings?.hours}
        whatsappNumber={settings?.whatsappNumber}
      />
    </div>
  );
}
