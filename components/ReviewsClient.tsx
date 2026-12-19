'use client';

import React, { useState } from 'react';

interface ReviewItem {
  id: string;
  authorName: string;
  serviceName: string;
  rating: number;
  comment: string;
  isVerifiedVisit: boolean;
  createdAt: string;
}

export default function ReviewsClient({ initialReviews }: { initialReviews: ReviewItem[] }) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [serviceName, setServiceName] = useState('Bridal Couture Makeup');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        credentials: 'include',
        body: JSON.stringify({ authorName, serviceName, rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to publish review.');
      } else {
        setReviews((prev) => [data.review, ...prev]);
        setAuthorName('');
        setComment('');
        setShowForm(false);
      }
    } catch {
      setError('Network error while publishing review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-gutter-xl py-8 sm:py-12 flex flex-col gap-6 sm:gap-gutter-xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-md uppercase tracking-wider text-accent-text">
            Verified Studio Reflections
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface mt-1">
            Verified Client Reviews
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Average rating{' '}
            <strong className="text-light-on-surface tabular-nums">{avgRating} / 5.0</strong> across{' '}
            <span className="tabular-nums">{reviews.length}</span> studio visits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary transition-colors"
        >
          <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
            rate_review
          </span>
          <span>{showForm ? 'Close Form' : 'Write a Review'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-light-surface-card border border-warm-border rounded p-gutter-xl shadow-sm grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
        >
          {error && (
            <div className="md:col-span-2 rounded bg-error-container text-on-error-container px-3 py-2 font-body text-body-sm">
              {error}
            </div>
          )}

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface">Your Name</span>
            <input
              type="text"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Roshni Mehta"
              className="rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface">Ritual / Service</span>
            <input
              type="text"
              required
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              className="rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface">Rating</span>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md"
            >
              <option value={5}>5 Stars — Exceptional</option>
              <option value={4}>4 Stars — Very Good</option>
              <option value={3}>3 Stars — Good</option>
            </select>
          </label>

          <label className="md:col-span-2 flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface">Your Experience</span>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share how your visit felt..."
              className="rounded border border-warm-border bg-light-surface px-3 py-2.5 font-body text-body-md"
            />
          </label>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-gutter-xl py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Publish Review'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
        {reviews.map((rev) => (
          <article
            key={rev.id}
            className="bg-light-surface-card border border-warm-border rounded p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-0.5 text-accent-text">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <span
                      key={idx}
                      className="material-symbols-outlined text-title-md"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      star
                    </span>
                  ))}
                </div>
                {rev.isVerifiedVisit && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                      verified
                    </span>
                    <span>Verified Visit</span>
                  </span>
                )}
              </div>
              <p className="font-body text-body-md text-light-on-surface">“{rev.comment}”</p>
            </div>
            <div className="pt-gutter-sm border-t border-warm-border flex items-center justify-between">
              <span className="font-title text-title-md text-light-on-surface">
                {rev.authorName}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {rev.serviceName}
              </span>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
