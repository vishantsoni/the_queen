'use client';

import React, { useState } from 'react';

interface JobItem {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  experience: string;
  description: string;
}

export default function CareersClient({ jobs }: { jobs: JobItem[] }) {
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || '');
  const [applicantName, setApplicantName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [experienceYears, setExperienceYears] = useState('3');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/careers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({
          jobId: selectedJobId || null,
          applicantName,
          phone,
          email,
          portfolioUrl,
          experienceYears: Number(experienceYears) || 1,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to submit application.');
      } else {
        setSuccessMsg('Application received! Our Atelier Director will review your portfolio shortly.');
        setApplicantName('');
        setPhone('');
        setEmail('');
        setPortfolioUrl('');
        setNotes('');
      }
    } catch {
      setError('Network error while submitting application.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex-1">
      <section className="bg-matte-black text-ivory-text border-b border-antique-gold/30 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <span className="font-label text-label-md uppercase tracking-widest text-champagne-gold">
              The Queen Atelier Talent
            </span>
            <h1 className="font-royal text-royal-display-mobile lg:text-royal-display text-ivory-text">
              Join Our Team
            </h1>
            <p className="font-body text-body-md sm:text-body-lg text-ivory-text/80 max-w-xl">
              Craft refined bridal, hair, and clinical skin experiences alongside Bhoomika Sharma in our Bandra West sanctuary.
            </p>
          </div>
          <div className="lg:col-span-5 rounded-lg overflow-hidden border border-antique-gold/40 aspect-[16/10]">
            <img
              src="/careers/images/image_1.png"
              alt="The Queen Salon & Studio team workspace"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-gutter-xl py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-gutter-xl items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Open Studio Positions
          </h2>
          {jobs.map((job) => (
            <article
              key={job.id}
              className={`bg-light-surface-card border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-sm transition-colors ${
                selectedJobId === job.id ? 'border-antique-gold ring-1 ring-antique-gold/40' : 'border-royal-border'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">
                  {job.department}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {job.location} · {job.type}
                </span>
              </div>
              <h3 className="font-headline text-headline-sm text-royal-text">{job.title}</h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {job.description}
              </p>
              <div className="pt-2 flex items-center justify-between">
                <span className="font-label text-label-md text-accent-text">
                  Experience: {job.experience}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedJobId(job.id)}
                  className="px-gutter-md py-2 rounded-lg bg-matte-black text-champagne-gold font-label text-label-md font-semibold"
                >
                  {selectedJobId === job.id ? 'Selected for Application' : 'Apply for Role'}
                </button>
              </div>
            </article>
          ))}
        </div>

        <form
          onSubmit={handleApply}
          className="lg:col-span-5 bg-light-surface-card border border-royal-border rounded-lg p-gutter-xl shadow-md flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-headline-sm text-royal-text">Submit Your Portfolio</h2>
          {error && (
            <div className="rounded bg-error-container text-on-error-container px-3 py-2 font-body text-body-sm">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="rounded bg-success-container text-on-success-container px-3 py-2 font-body text-body-sm">
              {successMsg}
            </div>
          )}

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-royal-text">Role</span>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="rounded border border-royal-border bg-crisp-ivory px-3 py-2.5 font-body text-body-md"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-royal-text">Full Name</span>
            <input
              type="text"
              required
              value={applicantName}
              onChange={(e) => setApplicantName(e.target.value)}
              placeholder="Tara Kulkarni"
              className="rounded border border-royal-border bg-crisp-ivory px-3 py-2.5 font-body text-body-md"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-royal-text">Mobile Number</span>
              <input
                type="tel"
                required
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9820451290"
                className="rounded border border-royal-border bg-crisp-ivory px-3 py-2.5 font-body text-body-md tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-royal-text">Years Experience</span>
              <input
                type="number"
                min={0}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="rounded border border-royal-border bg-crisp-ivory px-3 py-2.5 font-body text-body-md tabular-nums"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-royal-text">Email Address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="artist@example.in"
              className="rounded border border-royal-border bg-crisp-ivory px-3 py-2.5 font-body text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-royal-text">
              Instagram / Portfolio Link
            </span>
            <input
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://instagram.com/..."
              className="rounded border border-royal-border bg-crisp-ivory px-3 py-2.5 font-body text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-royal-text">Cover Note</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tell us about your signature craft..."
              className="rounded border border-royal-border bg-crisp-ivory px-3 py-2.5 font-body text-body-md"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-lg font-semibold transition-colors disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </form>
      </section>
    </main>
  );
}
