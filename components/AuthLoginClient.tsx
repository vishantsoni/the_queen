'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  role: string;
  homePath?: string;
}

interface BootstrapStatus {
  dbConfigured: boolean;
  adminClaimed: boolean;
  envPasscodeActive: boolean;
}

export default function AuthLoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get('redirect');

  const [mode, setMode] = useState<'otp' | 'staff'>('otp');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [bootstrap, setBootstrap] = useState<BootstrapStatus | null>(null);

  // OTP state
  const [phone, setPhone] = useState('9820451291');
  const [otpSent, setOtpSent] = useState(false);
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(0);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Staff / Claim state
  const [identifier, setIdentifier] = useState('bhoomika@thequeenstudio.in');
  const [password, setPassword] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimConfirm, setClaimConfirm] = useState('');

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [meRes, bsRes] = await Promise.all([
          fetch('/api/auth/me', { credentials: 'include' }),
          fetch('/api/auth/bootstrap-status', { credentials: 'include' }),
        ]);
        if (!active) return;
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.user) setCurrentUser(meData.user);
        }
        if (bsRes.ok) {
          const bsData = await bsRes.json();
          setBootstrap(bsData);
        }
      } catch {
        // Ignore transient check errors
      }
    })();

    if (redirectTarget && redirectTarget.startsWith('/admin')) {
      setMode('staff');
    }

    return () => {
      active = false;
    };
  }, [redirectTarget]);

  useEffect(() => {
    if (timer <= 0) return;
    const id = setInterval(() => {
      setTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timer]);

  async function handleSendOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        credentials: 'include',
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to send OTP.');
      } else {
        setOtpSent(true);
        setTimer(30);
        if (data.previewOtp) {
          setPreviewOtp(data.previewOtp);
          setOtpDigits(String(data.previewOtp).split(''));
        } else {
          setPreviewOtp(null);
          setOtpDigits(['', '', '', '', '', '']);
        }
        setStatusMsg(`OTP sent to +91 ${data.phone}`);
        setTimeout(() => otpRefs.current[0]?.focus(), 50);
      }
    } catch {
      setError('Network error while sending OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    setError(null);
    setLoading(true);
    const code = otpDigits.join('');
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        credentials: 'include',
        body: JSON.stringify({ phone, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid OTP.');
      } else {
        const nextUrl = redirectTarget || data.redirectTo || '/profile/CustomerDashboard.html';
        router.push(nextUrl);
        router.refresh();
      }
    } catch {
      setError('Network error while verifying OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function handleStaffLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/staff-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        credentials: 'include',
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid staff credentials.');
      } else {
        const nextUrl = redirectTarget || data.redirectTo || '/admin-dashboard/AnalyticsDashboard.html';
        router.push(nextUrl);
        router.refresh();
      }
    } catch {
      setError('Network error during sign-in.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminClaim(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (claimPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (claimPassword !== claimConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/admin-claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        credentials: 'include',
        body: JSON.stringify({ password: claimPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to claim Super Admin account.');
      } else {
        const nextUrl = redirectTarget || data.redirectTo || '/admin-dashboard/AnalyticsDashboard.html';
        router.push(nextUrl);
        router.refresh();
      }
    } catch {
      setError('Network error while claiming Super Admin account.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      setCurrentUser(null);
      setStatusMsg('Signed out cleanly.');
    } finally {
      setLoading(false);
    }
  }

  function handleOtpChange(idx: number, val: string) {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[idx] = clean;
    setOtpDigits(next);
    if (clean && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  }

  const showFirstRunClaim =
    mode === 'staff' &&
    bootstrap?.dbConfigured &&
    !bootstrap.adminClaimed &&
    !bootstrap.envPasscodeActive;

  return (
    <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-screen">
      {/* Left Obsidian Editorial Panel */}
      <section className="lg:col-span-6 relative bg-matte-black text-ivory-text flex flex-col justify-between p-gutter-xl lg:p-14 overflow-hidden min-h-[420px] lg:min-h-screen">
        <img
          src="images/image_1.png"
          alt="The Queen Salon & Studio interior"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-matte-black/85 via-matte-black/65 to-matte-black/95" />

        {/* Top Back Link & Brand Header */}
        <div className="relative z-10 flex items-center justify-between gap-gutter-md">
          <a
            href="../home/Home.html"
            className="inline-flex items-center gap-gutter-xs text-ivory-text/80 hover:text-champagne-gold font-label text-label-md transition-colors"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Studio</span>
          </a>
          <span className="font-label text-label-sm uppercase tracking-widest text-champagne-gold border border-antique-gold/40 px-3 py-1 rounded-full">
            Member Sanctuary
          </span>
        </div>

        {/* Centerpiece Dark Logo & Quote */}
        <div className="relative z-10 my-auto py-10 flex flex-col items-start gap-gutter-lg max-w-lg">
          <div className="flex items-center gap-gutter-md">
            <img
              src="images/image_2.png"
              alt="The Queen Salon & Studio Gold Lotus Logo"
              className="h-24 w-24 object-contain rounded-lg border border-antique-gold/40 bg-matte-black/80 p-1"
            />
            <div>
              <p className="font-royal text-royal-subhead text-champagne-gold tracking-wider uppercase">
                The Queen
              </p>
              <p className="font-label text-label-md text-ivory-text/80 tracking-widest uppercase">
                Salon &amp; Studio · By Bhoomika Sharma
              </p>
            </div>
          </div>

          <div className="w-20 h-px bg-antique-gold/60" />

          <blockquote className="font-headline italic text-headline-md lg:text-headline-lg text-ivory-text leading-snug">
            “True luxury is unhurried care—where every ritual is tailored to your radiance.”
          </blockquote>
          <p className="font-body text-body-md text-ivory-text/75">
            Sign in with your registered mobile number to manage appointments, track bridal &amp; beauty package sittings, and download invoices.
          </p>
        </div>

        {/* Bottom Studio Credentials */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-antique-gold/25 text-ivory-text/70 font-label text-label-sm">
          <span>Hair · Beauty · Bridal</span>
          <span>Bandra West &amp; Juhu Suites</span>
        </div>
      </section>

      {/* Right Ivory Auth Card Panel */}
      <section className="lg:col-span-6 bg-crisp-ivory flex flex-col justify-center items-center p-gutter-xl lg:p-16">
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          {currentUser && (
            <div className="bg-light-surface-card border border-antique-gold/60 rounded-lg p-gutter-md flex items-center justify-between gap-gutter-md shadow-sm">
              <div>
                <p className="font-label text-label-sm uppercase tracking-wider text-accent-text">
                  Signed In · {currentUser.role.replace('_', ' ')}
                </p>
                <p className="font-title text-title-md text-royal-text">{currentUser.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={currentUser.homePath || '/profile/CustomerDashboard.html'}
                  className="px-3 py-1.5 rounded-lg bg-matte-black text-ivory-text font-label text-label-sm font-semibold"
                >
                  Open Portal
                </a>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loading}
                  className="px-3 py-1.5 rounded-lg border border-royal-border text-royal-text font-label text-label-sm hover:bg-light-surface-container"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {/* Card */}
          <div className="bg-light-surface-card border border-royal-border rounded-lg shadow-md p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md uppercase tracking-widest text-accent-text">
                  {mode === 'otp' ? 'Client Access' : 'Studio & Partner Access'}
                </span>
                <h1 className="font-royal text-royal-headline text-royal-text">Welcome Back</h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {mode === 'otp'
                    ? 'Enter your 10-digit mobile number for instant OTP sign-in.'
                    : showFirstRunClaim
                      ? 'First-run setup: claim your Super Admin password to unlock studio management.'
                      : 'Sign in with your studio email or registered mobile and password.'}
                </p>
              </div>
            </div>

            {/* Subtle Mode Switcher */}
            <div className="grid grid-cols-2 rounded-lg bg-light-surface-container p-1 border border-royal-border">
              <button
                type="button"
                onClick={() => {
                  setMode('otp');
                  setError(null);
                }}
                className={`py-2 rounded-md font-label text-label-md transition-colors ${
                  mode === 'otp'
                    ? 'bg-matte-black text-champagne-gold font-semibold shadow-sm'
                    : 'text-light-on-surface-variant hover:text-royal-text'
                }`}
              >
                Client OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('staff');
                  setError(null);
                }}
                className={`py-2 rounded-md font-label text-label-md transition-colors ${
                  mode === 'staff'
                    ? 'bg-matte-black text-champagne-gold font-semibold shadow-sm'
                    : 'text-light-on-surface-variant hover:text-royal-text'
                }`}
              >
                Staff &amp; Admin
              </button>
            </div>

            {bootstrap && !bootstrap.dbConfigured && (
              <div className="rounded-lg border border-warning/40 bg-warning-container px-3.5 py-2.5 text-on-warning-container font-body text-body-sm">
                Add <code className="font-semibold">DATABASE_URL</code> in AI Studio Settings → Secrets to enable live database sign-in.
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-error/30 bg-error-container px-3.5 py-2.5 text-on-error-container font-body text-body-sm">
                {error}
              </div>
            )}

            {statusMsg && !error && (
              <div className="rounded-lg border border-success/30 bg-success-container px-3.5 py-2.5 text-on-success-container font-body text-body-sm">
                {statusMsg}
              </div>
            )}

            {mode === 'otp' ? (
              <>
                <form onSubmit={handleSendOtp} className="flex flex-col gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-royal-text font-semibold">
                      Mobile Number
                    </span>
                    <div className="flex items-center rounded-lg border border-royal-border bg-crisp-ivory focus-within:border-antique-gold focus-within:ring-1 focus-within:ring-antique-gold overflow-hidden">
                      <span className="px-3.5 py-3 bg-light-surface-container border-r border-royal-border font-body text-body-md font-semibold text-royal-text tabular-nums select-none">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9820451291"
                        className="w-full border-0 bg-transparent px-3.5 py-3 font-body text-body-lg text-royal-text tabular-nums focus:outline-none"
                        required
                      />
                    </div>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg bg-antique-gold hover:bg-champagne-gold text-matte-black font-label text-label-lg font-semibold shadow-sm transition-colors disabled:opacity-60"
                  >
                    <span>{loading ? 'Sending...' : 'Send OTP'}</span>
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </form>

                <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-royal-border">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-xs text-on-success-container bg-success-container px-2.5 py-1 rounded-full font-label text-label-sm font-medium">
                      <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                        verified
                      </span>
                      <span>
                        {otpSent ? `OTP Sent to +91 ${phone}` : '6-Digit Verification'}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={timer > 0 || loading}
                      onClick={() => handleSendOtp()}
                      className="font-label text-label-sm text-accent-text hover:text-royal-text underline disabled:opacity-50"
                    >
                      {timer > 0 ? `Resend in ${timer}s` : 'Resend OTP'}
                    </button>
                  </div>

                  {previewOtp && (
                    <p className="font-body text-body-sm text-accent-text bg-accent-container/60 px-3 py-1.5 rounded-lg">
                      Preview OTP (no SMS gateway configured):{' '}
                      <strong className="tabular-nums text-royal-text">{previewOtp}</strong>
                    </p>
                  )}

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="otp-0"
                      className="font-label text-label-md text-royal-text font-semibold"
                    >
                      Enter 6-Digit Verification Code
                    </label>
                    <div className="grid grid-cols-6 gap-2">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          id={`otp-${idx}`}
                          ref={(el) => {
                            otpRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          aria-label={`OTP digit ${idx + 1}`}
                          className="h-12 text-center rounded-lg border border-antique-gold bg-crisp-ivory font-body text-title-lg font-semibold text-royal-text tabular-nums focus:border-matte-black focus:outline-none"
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={loading || otpDigits.join('').length !== 6}
                    onClick={handleVerifyOtp}
                    className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg bg-matte-black hover:bg-royal-text text-ivory-text font-label text-label-lg font-semibold shadow-sm transition-colors disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-body-lg text-champagne-gold" aria-hidden="true">
                      lock_open
                    </span>
                    <span>{loading ? 'Verifying...' : 'Verify & Continue to Dashboard'}</span>
                  </button>
                </div>
              </>
            ) : showFirstRunClaim ? (
              <form onSubmit={handleAdminClaim} className="flex flex-col gap-gutter-md">
                <div className="rounded-lg border border-antique-gold/50 bg-accent-container/40 px-3.5 py-2.5">
                  <p className="font-label text-label-md text-royal-text font-semibold">
                    Initial Super Admin Setup
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Account: <strong>bhoomika@thequeenstudio.in</strong> (9820451290)
                  </p>
                </div>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-royal-text font-semibold">
                    Create Super Admin Password
                  </span>
                  <input
                    type="password"
                    minLength={8}
                    value={claimPassword}
                    onChange={(e) => setClaimPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-royal-border bg-crisp-ivory px-3.5 py-3 font-body text-body-md text-royal-text focus:border-antique-gold focus:outline-none"
                    required
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-royal-text font-semibold">
                    Confirm Password
                  </span>
                  <input
                    type="password"
                    minLength={8}
                    value={claimConfirm}
                    onChange={(e) => setClaimConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-lg border border-royal-border bg-crisp-ivory px-3.5 py-3 font-body text-body-md text-royal-text focus:border-antique-gold focus:outline-none"
                    required
                  />
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg bg-matte-black hover:bg-royal-text text-ivory-text font-label text-label-lg font-semibold shadow-sm transition-colors disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-body-lg text-champagne-gold" aria-hidden="true">
                    verified_user
                  </span>
                  <span>{loading ? 'Securing Studio...' : 'Claim Super Admin & Enter Studio'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleStaffLogin} className="flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-royal-text font-semibold">
                    Studio Email or Mobile
                  </span>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="bhoomika@thequeenstudio.in"
                    className="w-full rounded-lg border border-royal-border bg-crisp-ivory px-3.5 py-3 font-body text-body-md text-royal-text focus:border-antique-gold focus:outline-none"
                    required
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-royal-text font-semibold">
                    Password / Passcode
                  </span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your studio password"
                    className="w-full rounded-lg border border-royal-border bg-crisp-ivory px-3.5 py-3 font-body text-body-md text-royal-text focus:border-antique-gold focus:outline-none"
                    required
                  />
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-lg bg-matte-black hover:bg-royal-text text-ivory-text font-label text-label-lg font-semibold shadow-sm transition-colors disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-body-lg text-champagne-gold" aria-hidden="true">
                    lock_open
                  </span>
                  <span>{loading ? 'Signing In...' : 'Sign In to Studio Portal'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Subtle Affiliate Partner Link */}
          <div className="bg-light-surface-card border border-royal-border rounded-lg px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-accent-text" aria-hidden="true">
                handshake
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Looking to earn commissions?
              </span>
            </div>
            <a
              href="../affiliate/AffiliateLanding.html"
              className="font-label text-label-md font-semibold text-royal-text hover:text-accent-text underline underline-offset-4 whitespace-nowrap"
            >
              Register as Affiliate Partner
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
