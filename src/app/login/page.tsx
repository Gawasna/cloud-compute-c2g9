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

const MIMIC_CHART_BARS = [
  { inbound: 58, outbound: 36 },
  { inbound: 82, outbound: 48 },
  { inbound: 64, outbound: 54 },
  { inbound: 92, outbound: 42 },
  { inbound: 70, outbound: 60 },
  { inbound: 86, outbound: 52 },
];

const MIMIC_LEDGER_ROWS = [
  { dot: 'bg-[#0F6E4A]', pillBg: 'bg-[#E8F7F0] border-[#B4E3CE]', skuWidth: 'w-16', qtyWidth: 'w-6' },
  { dot: 'bg-[#9A5508]', pillBg: 'bg-[#FEF6E6] border-[#F6DB9E]', skuWidth: 'w-14', qtyWidth: 'w-5' },
  { dot: 'bg-[#B91C1C]', pillBg: 'bg-[#FEEEEE] border-[#F8C9C9]', skuWidth: 'w-18', qtyWidth: 'w-4' },
];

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
    <main className="min-h-screen bg-[#F7F8FB] grid grid-cols-1 lg:grid-cols-[minmax(440px,1fr)_minmax(480px,1.08fr)]">
      <div className="relative flex flex-col justify-center px-6 py-16 sm:px-10 lg:px-14">
        <div className="absolute top-5 right-6 z-10">
          <LanguageSwitcher />
        </div>

        <section className="max-w-[420px] w-full mx-auto">
          <div className="flex items-center gap-3 mb-9">
            <span
              className="w-10 h-10 rounded-[8px] bg-[#23204A] text-[#F6F7FB] inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <BoxesIcon size={20} />
            </span>
            <span className="text-[22px] font-bold tracking-[-0.03em] text-[#181B2C]">
              Cloud<span className="text-[#4C3FB8]">Stock</span>
            </span>
          </div>

          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#68708A] mb-2">
            {t.login.eyebrow}
          </div>
          <h1 className="text-[34px] font-bold tracking-tight text-[#181B2C] leading-[1.15] mb-2.5">
            {t.login.title}
          </h1>
          <p className="text-sm text-[#68708A] leading-relaxed mb-7">
            {t.login.welcome}
          </p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label
                htmlFor="cloud-email"
                className="block text-[13px] font-medium text-[#474D66] mb-1.5"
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
                className="w-full h-11 px-3.5 rounded-lg border border-[#D9DDE9] bg-white text-sm text-[#181B2C] placeholder:text-[#68708A]/70 transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-[#4C3FB8] focus:ring-[3px] focus:ring-[#6358D4]/25"
              />
            </div>

            <div>
              <label
                htmlFor="cloud-password"
                className="block text-[13px] font-medium text-[#474D66] mb-1.5"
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
                  className="w-full h-11 pl-3.5 pr-11 rounded-lg border border-[#D9DDE9] bg-white text-sm text-[#181B2C] placeholder:text-[#68708A]/70 transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-[#4C3FB8] focus:ring-[3px] focus:ring-[#6358D4]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t.login.hideAria : t.login.showAria}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md inline-flex items-center justify-center text-[#68708A] hover:text-[#181B2C] hover:bg-[#ECEEF5] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#6358D4]/40 cursor-pointer"
                >
                  {showPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                className="bg-[#FEEEEE] border border-[#F8C9C9] text-[#B91C1C] rounded-lg px-3.5 py-2.5 text-[13px] leading-snug"
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              className="w-full h-11 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4C3FB8] hover:bg-[#3B3096] text-white text-sm font-semibold transition-colors duration-150 focus:outline-none focus:ring-[3px] focus:ring-[#6358D4]/35 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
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

          <div className="mt-7 pt-5 border-t border-[#D9DDE9] text-xs text-[#68708A] leading-relaxed">
            {t.login.needAccount}
          </div>
        </section>
      </div>

      <aside
        className="hidden lg:flex flex-col justify-center px-12 xl:px-16 py-12 bg-[#23204A] text-[#F6F7FB] relative overflow-hidden"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      >
        <div className="max-w-[520px] w-full mx-auto flex flex-col gap-6">
          {/* Tier 1: Headline + concise subtitle */}
          <div>
            <h2 className="text-[32px] xl:text-[36px] font-bold tracking-tight leading-[1.15] text-[#F6F7FB] whitespace-pre-line">
              {t.login.asideTitle}
            </h2>
            <p className="mt-3 text-[15px] text-[#C4C8E2] leading-relaxed">
              {t.login.asideDesc}
            </p>
          </div>

          {/* Tier 2: Bounded Mimic UI Card */}
          <div
            className="w-full h-[236px] rounded-[12px] bg-[#FFFFFF] border border-white/15 shadow-2xl overflow-hidden flex flex-col"
            aria-hidden="true"
          >
            {/* Thin top chrome bar */}
            <div className="h-8 shrink-0 bg-[#F4F5F8] border-b border-[#D9DDE9] px-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#CBD5E1]" />
                <span className="w-2 h-2 rounded-full bg-[#CBD5E1]" />
                <span className="w-2 h-2 rounded-full bg-[#CBD5E1]" />
              </div>
              <div className="h-4 w-32 rounded bg-white border border-[#D9DDE9]" />
              <div className="w-4 h-4 rounded-full bg-[#EEF0FC] border border-[#C7CCF4]" />
            </div>

            {/* App body: rail + canvas */}
            <div className="flex flex-1 min-h-0">
              {/* Narrow sidebar rail */}
              <div className="w-[88px] shrink-0 bg-[#E7E9F1] border-r border-[#CFD4E3] p-2.5 flex flex-col gap-2">
                <div className="w-5 h-5 rounded-[4px] bg-[#23204A] mb-1" />
                <div className="h-6 rounded-[5px] bg-white border border-[#CFD4E3] border-l-[3px] border-l-[#4C3FB8] flex items-center px-2">
                  <div className="h-1.5 w-10 rounded-full bg-[#4C3FB8]/40" />
                </div>
                <div className="h-1.5 w-11 rounded-full bg-[#C7CEDF] ml-1.5" />
                <div className="h-1.5 w-9 rounded-full bg-[#C7CEDF] ml-1.5" />
                <div className="h-1.5 w-12 rounded-full bg-[#C7CEDF] ml-1.5" />
              </div>

              {/* Main canvas */}
              <div className="flex-1 bg-[#F4F5F8] p-2.5 flex flex-col gap-2 min-w-0 overflow-hidden">
                {/* 2 compact KPI tiles */}
                <div className="grid grid-cols-2 gap-2 shrink-0">
                  <div className="rounded-[6px] border border-[#D9DDE9] bg-white px-2.5 py-2">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="h-1.5 w-12 rounded bg-[#D9DDE9]" />
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#E8F7F0] border border-[#B4E3CE]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0F6E4A]" />
                      </span>
                    </div>
                    <div className="text-[18px] leading-none font-mono font-bold text-[#181B2C] tabular-nums">
                      1,248
                    </div>
                  </div>

                  <div className="rounded-[6px] border border-[#D9DDE9] bg-white px-2.5 py-2">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="h-1.5 w-12 rounded bg-[#D9DDE9]" />
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#FEF6E6] border border-[#F6DB9E]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#9A5508]" />
                      </span>
                    </div>
                    <div className="text-[18px] leading-none font-mono font-bold text-[#181B2C] tabular-nums">
                      14
                    </div>
                  </div>
                </div>

                {/* Bottom row: Bar chart + Ledger status rows */}
                <div className="grid grid-cols-[1.35fr_1fr] gap-2 flex-1 min-h-0">
                  {/* Bar chart sub-card */}
                  <div className="rounded-[6px] border border-[#D9DDE9] bg-white p-2.5 flex flex-col min-h-0">
                    <div className="flex items-center justify-between mb-1.5 shrink-0">
                      <div className="h-1.5 w-16 rounded bg-[#D9DDE9]" />
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#4C3FB8]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
                      </div>
                    </div>
                    <div
                      className="flex-1 min-h-0 flex items-end justify-between gap-2 px-1 pt-2"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(to top, #ECEEF5 0, #ECEEF5 1px, transparent 1px, transparent 22px)',
                      }}
                    >
                      {MIMIC_CHART_BARS.map((pair, idx) => (
                        <div key={idx} className="flex-1 h-full flex items-end justify-center gap-1">
                          <div
                            className="w-2 rounded-t-[2px] bg-[#4C3FB8]"
                            style={{ height: `${pair.inbound}%` }}
                          />
                          <div
                            className="w-2 rounded-t-[2px] bg-[#D97706]"
                            style={{ height: `${pair.outbound}%` }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Ledger status rows sub-card */}
                  <div className="rounded-[6px] border border-[#D9DDE9] bg-white overflow-hidden flex flex-col min-h-0">
                    <div className="h-5 shrink-0 bg-[#ECEEF5] border-b border-[#D9DDE9] px-2 flex items-center justify-between">
                      <div className="h-1.5 w-12 rounded bg-[#CFD4E3]" />
                      <div className="h-1.5 w-6 rounded bg-[#CFD4E3]" />
                    </div>
                    <div className="flex flex-1 flex-col min-h-0">
                      {MIMIC_LEDGER_ROWS.map((row, idx) => (
                        <div
                          key={idx}
                          className="flex-1 flex items-center justify-between px-2 border-b last:border-b-0 border-[#ECEEF5]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-full border ${row.pillBg}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${row.dot}`} />
                            </span>
                            <div className={`h-1.5 ${row.skuWidth} rounded bg-[#CFD4E3]`} />
                          </div>
                          <div className={`h-1.5 ${row.qtyWidth} rounded bg-[#D9DDE9] shrink-0`} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tier 3: 3 Capability Pills */}
          <div className="flex flex-wrap items-center gap-2.5">
            {[t.login.feature1, t.login.feature2, t.login.feature3].map((feature) => (
              <span
                key={feature}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#433E7E] bg-[#2E2A5E]/80 px-3 py-1.5 text-xs font-medium text-[#E4E7F5]"
              >
                <CheckCircle2Icon size={14} className="text-[#9FA8FF] shrink-0" />
                <span>{feature}</span>
              </span>
            ))}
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
