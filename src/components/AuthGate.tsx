'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Dashboard from '@/components/Dashboard';
import BrandSplashScreen from '@/components/ui/BrandSplashScreen';
import { getIdentity, type Identity } from '@/lib/auth/client';

export default function AuthGate() {
  const router = useRouter();
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    getIdentity()
      .then((user) => {
        if (!alive) return;
        if (!user) router.replace('/login');
        else setIdentity(user);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : 'Authentication error.');
      });
    return () => {
      alive = false;
    };
  }, [router]);

  if (error)
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#E6EBF2] rounded-[10px] p-8 shadow-sm text-center space-y-4">
          <div
            className="w-12 h-12 rounded-full bg-[#FEF2F2] border border-[#FEE2E2] text-[#DC2626] mx-auto flex items-center justify-center"
            aria-hidden="true"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          </div>
          <h1 className="text-lg font-semibold text-[#1E293B]">
            Authentication Failed
          </h1>
          <p
            role="alert"
            className="text-sm text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5 leading-snug"
          >
            {error}
          </p>
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-10 inline-flex items-center justify-center rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-[3px] focus:ring-[#60A5FA]/40 cursor-pointer"
            >
              Retry
            </button>
            <a
              href="/login"
              className="w-full h-10 inline-flex items-center justify-center rounded-lg border border-[#E6EBF2] bg-white hover:bg-[#F8FAFC] text-[#475569] text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-[3px] focus:ring-[#60A5FA]/30"
            >
              Back to Sign In
            </a>
          </div>
        </div>
      </div>
    );

  if (!identity) return <BrandSplashScreen />;
  return <Dashboard identity={identity} />;
}
