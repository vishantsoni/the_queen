import React, { Suspense } from 'react';
import AuthLoginClient from '@/components/AuthLoginClient';

export default function CustomerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-crisp-ivory flex items-center justify-center font-body text-royal-text">
          Loading studio access...
        </div>
      }
    >
      <AuthLoginClient />
    </Suspense>
  );
}
