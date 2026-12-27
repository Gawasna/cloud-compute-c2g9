'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getIdentity, login, logout } from '@/lib/auth/client';
import {
  BoxesIcon,
  EyeIcon,
  EyeOffIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
} from '@/components/ui/Icons';
import { I18nProvider, useI18n, LanguageSwitcher } from '@/lib/i18n';

function LoginForm() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getIdentity()
      .then((user) => {
        if (active && user) router.replace('/');
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
      const identity = await getIdentity();
      if (!identity) {
        throw new Error(
          locale === 'vi'
            ? 'Không thể xác thực phiên làm việc của tài khoản.'
            : 'Unable to verify account session.'
        );
      }
      router.replace('/');
    } catch (err) {
      await logout().catch(() => {});
      setError(
        err instanceof Error
          ? err.message
          : locale === 'vi'
          ? 'Đăng nhập không thành công.'
          : 'Sign-in failed.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative min-h-screen bg-[#F6F8FB] grid grid-cols-1 lg:grid-cols-[minmax(400px,1fr)_minmax(380px,0.95fr)]">
      <div className="absolute top-5 right-6 z-10">
        <LanguageSwitcher />
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <section className="w-full max-w-[440px] bg-white border border-[#E6EBF2] rounded-[10px] p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-7">
            <span
              className="w-10 h-10 rounded-[10px] bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <BoxesIcon size={22} />
            </span>
            <span className="text-[22px] font-bold tracking-[-0.03em] text-[#1E293B]">
              Cloud<span className="text-[#2563EB]">Stock</span>
            </span>
          </div>

          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#2563EB] mb-2">
            {t.login.eyebrow}
          </div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#1E293B] leading-tight mb-2">
            {t.login.title}
          </h1>
          <p className="text-sm text-[#64748B] leading-relaxed mb-6">
            {t.login.welcome}
          </p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label
                htmlFor="cloud-email"
                className="block text-[13px] font-medium text-[#475569] mb-1.5"
              >
                {t.login.email}
              </label>
              <input
                id="cloud-email"
                type="email"
                autoComplete="username"
                placeholder={t.login.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-11 px-3.5 rounded-lg border border-[#E6EBF2] bg-white text-sm text-[#1E293B] placeholder:text-[#94A3B8] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-[#2563EB] focus:ring-[3px] focus:ring-[#60A5FA]/30"
              />
            </div>

            <div>
              <label
                htmlFor="cloud-password"
                className="block text-[13px] font-medium text-[#475569] mb-1.5"
              >
                {t.login.password}
              </label>
              <div className="relative">
                <input
                  id="cloud-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={1}
                  placeholder={t.login.passwordPlaceholder}
                  className="w-full h-11 pl-3.5 pr-11 rounded-lg border border-[#E6EBF2] bg-white text-sm text-[#1E293B] placeholder:text-[#94A3B8] transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-[#2563EB] focus:ring-[3px] focus:ring-[#60A5FA]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t.login.hideAria : t.login.showAria}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md inline-flex items-center justify-center text-[#64748B] hover:text-[#1E293B] hover:bg-[#F8FAFC] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#60A5FA]/50 cursor-pointer"
                >
                  {showPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                className="bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] rounded-lg px-3.5 py-2.5 text-[13px] leading-snug"
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              className="w-full h-11 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors duration-150 focus:outline-none focus:ring-[3px] focus:ring-[#60A5FA]/40 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              type="submit"
              disabled={busy || checking}
            >
              {busy ? (
                t.login.submitting
              ) : checking ? (
                t.login.checking
              ) : (
                <span className="inline-flex items-center justify-center gap-1.5">
                  <span>{t.login.submit}</span>
                  <ArrowRightIcon size={16} />
                </span>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E6EBF2] text-xs text-[#64748B] leading-relaxed">
            {t.login.needAccount}
          </div>
        </section>
      </div>

      <aside
        className="hidden lg:flex flex-col justify-center px-12 xl:px-16 py-12 bg-[#F1F6FD] border-l border-[#DBEAFE]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(37,99,235,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(37,99,235,0.06) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      >
        <div
          className="w-14 h-14 rounded-xl bg-white border border-[#DBEAFE] text-[#2563EB] inline-flex items-center justify-center shadow-[0_1px_2px_rgba(37,99,235,0.08)] mb-6"
          aria-hidden="true"
        >
          <BoxesIcon size={30} />
        </div>
        <h2 className="text-[30px] font-bold tracking-[-0.03em] text-[#1E293B] leading-[1.2] mb-4">
          {locale === 'vi' ? (
            <>
              Kiểm soát tồn kho chặt chẽ.
              <br />
              Mọi lúc, mọi nơi.
            </>
          ) : (
            <>
              Control your inventory.
              <br />
              Anytime, anywhere.
            </>
          )}
        </h2>
        <p className="text-[15px] text-[#475569] leading-relaxed max-w-[460px] mb-8">
          {t.login.asideDesc}
        </p>
        <div className="flex flex-col gap-3 max-w-[460px]">
          <div className="flex items-center gap-3 bg-white border border-[#DBEAFE] rounded-[10px] px-4 py-3 text-sm font-medium text-[#1E293B] shadow-[0_1px_2px_rgba(37,99,235,0.04)]">
            <CheckCircle2Icon size={16} className="text-[#2563EB] shrink-0" />
            <span>{t.login.feature1}</span>
          </div>
          <div className="flex items-center gap-3 bg-white border border-[#DBEAFE] rounded-[10px] px-4 py-3 text-sm font-medium text-[#1E293B] shadow-[0_1px_2px_rgba(37,99,235,0.04)]">
            <CheckCircle2Icon size={16} className="text-[#2563EB] shrink-0" />
            <span>{t.login.feature2}</span>
          </div>
          <div className="flex items-center gap-3 bg-white border border-[#DBEAFE] rounded-[10px] px-4 py-3 text-sm font-medium text-[#1E293B] shadow-[0_1px_2px_rgba(37,99,235,0.04)]">
            <CheckCircle2Icon size={16} className="text-[#2563EB] shrink-0" />
            <span>{t.login.feature3}</span>
          </div>
        </div>
      </aside>
    </main>
  );
}

export default function LoginPage() {
  return (
    <I18nProvider>
      <LoginForm />
    </I18nProvider>
  );
}
