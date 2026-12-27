'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getIdentity, login, logout } from '@/lib/auth/client';
import {
  BoxesIcon,
  EyeIcon,
  EyeOffIcon,
  ArrowRightIcon,
} from '@/components/ui/Icons';
import { I18nProvider, useI18n, LanguageSwitcher } from '@/lib/i18n';

const LEDGER_PREVIEW_ROWS = [
  {
    sku: 'SKU-EL-0041',
    itemVi: 'Bộ chuyển mạch Ethernet 24P',
    itemEn: '24P Ethernet Switch',
    qty: '42',
    status: 'in_stock' as const,
  },
  {
    sku: 'SKU-OF-0118',
    itemVi: 'Hộp mực in laser đen A4',
    itemEn: 'Black Laser Toner Cartridge',
    qty: '8',
    status: 'low_stock' as const,
  },
  {
    sku: 'SKU-HW-0087',
    itemVi: 'Cảm biến nhiệt độ công nghiệp',
    itemEn: 'Industrial Thermal Sensor',
    qty: '0',
    status: 'out_of_stock' as const,
  },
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
    <main className="min-h-screen bg-[#F7FAFA] grid grid-cols-1 lg:grid-cols-[minmax(440px,1fr)_minmax(460px,1.05fr)]">
      <div className="relative flex flex-col justify-center px-6 py-16 sm:px-10 lg:px-14">
        <div className="absolute top-5 right-6 z-10">
          <LanguageSwitcher />
        </div>

        <section className="max-w-[420px] w-full mx-auto">
          <div className="flex items-center gap-3 mb-9">
            <span
              className="w-10 h-10 rounded-[8px] bg-[#114B54] text-[#F4F8F9] inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <BoxesIcon size={20} />
            </span>
            <span className="text-[22px] font-bold tracking-[-0.03em] text-[#13262A]">
              Cloud<span className="text-[#0F6A73]">Stock</span>
            </span>
          </div>

          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5E747A] mb-2">
            {t.login.eyebrow}
          </div>
          <h1 className="text-[34px] font-bold tracking-tight text-[#13262A] leading-[1.15] mb-2.5">
            {t.login.title}
          </h1>
          <p className="text-sm text-[#5E747A] leading-relaxed mb-7">
            {t.login.welcome}
          </p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label
                htmlFor="cloud-email"
                className="block text-[13px] font-medium text-[#3B5258] mb-1.5"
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
                className="w-full h-11 px-3.5 rounded-lg border border-[#CDD9DC] bg-white text-sm text-[#13262A] placeholder:text-[#5E747A]/70 transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-[#0F6A73] focus:ring-[3px] focus:ring-[#148590]/25"
              />
            </div>

            <div>
              <label
                htmlFor="cloud-password"
                className="block text-[13px] font-medium text-[#3B5258] mb-1.5"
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
                  className="w-full h-11 pl-3.5 pr-11 rounded-lg border border-[#CDD9DC] bg-white text-sm text-[#13262A] placeholder:text-[#5E747A]/70 transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-[#0F6A73] focus:ring-[3px] focus:ring-[#148590]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t.login.hideAria : t.login.showAria}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md inline-flex items-center justify-center text-[#5E747A] hover:text-[#13262A] hover:bg-[#E8EFF1] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#148590]/40 cursor-pointer"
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
              className="w-full h-11 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F6A73] hover:bg-[#0B5259] text-white text-sm font-semibold transition-colors duration-150 focus:outline-none focus:ring-[3px] focus:ring-[#148590]/35 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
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

          <div className="mt-7 pt-5 border-t border-[#CDD9DC] text-xs text-[#5E747A] leading-relaxed">
            {t.login.needAccount}
          </div>
        </section>
      </div>

      <aside
        className="hidden lg:flex flex-col justify-center px-12 xl:px-16 py-12 bg-[#114B54] text-[#F4F8F9]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      >
        <div className="max-w-[500px] w-full">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#B8D6DA] mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Nền tảng vận hành kho' : 'Inventory Operations Ledger'}</span>
          </div>

          <h2 className="text-[38px] xl:text-[44px] leading-[1.12] font-bold tracking-tight text-[#F4F8F9] mb-4">
            {locale === 'vi' ? (
              <>
                Kiểm soát tồn kho.
                <br />
                Chính xác từng SKU.
              </>
            ) : (
              <>
                Control your stock.
                <br />
                Precision at every SKU.
              </>
            )}
          </h2>
          <p className="text-[15px] text-[#B8D6DA] leading-relaxed max-w-md mb-8">
            {t.login.asideDesc}
          </p>

          <div className="bg-[#185E69]/85 border border-[#2A7682] rounded-[10px] p-5 text-[#F4F8F9]">
            <div className="flex items-center justify-between mb-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#B8D6DA]">
                {locale === 'vi' ? 'Trích xuất sổ cái' : 'Ledger Snapshot'}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[#B8D6DA]">
                {locale === 'vi' ? '3 mã mẫu' : '3 SKUs'}
              </span>
            </div>

            <div className="divide-y divide-[#2A7682]/80">
              {LEDGER_PREVIEW_ROWS.map((row) => {
                const statusMeta =
                  row.status === 'in_stock'
                    ? {
                        label: locale === 'vi' ? 'Còn hàng' : 'In Stock',
                        dot: 'bg-[#34D399]',
                        pill: 'bg-[#10B981]/15 border-[#34D399]/35 text-[#A7F3D0]',
                      }
                    : row.status === 'low_stock'
                    ? {
                        label: locale === 'vi' ? 'Sắp hết' : 'Low Stock',
                        dot: 'bg-[#FBBF24]',
                        pill: 'bg-[#F59E0B]/15 border-[#FBBF24]/35 text-[#FDE68A]',
                      }
                    : {
                        label: locale === 'vi' ? 'Hết hàng' : 'Out of Stock',
                        dot: 'bg-[#F87171]',
                        pill: 'bg-[#EF4444]/15 border-[#F87171]/35 text-[#FECACA]',
                      };

                return (
                  <div
                    key={row.sku}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-mono tabular-nums font-semibold text-[#F4F8F9]">
                        {row.sku}
                      </div>
                      <div className="text-[12px] text-[#B8D6DA] truncate">
                        {locale === 'vi' ? row.itemVi : row.itemEn}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[14px] font-mono tabular-nums font-semibold text-[#F4F8F9]">
                        {row.qty}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-medium ${statusMeta.pill}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`}
                          aria-hidden="true"
                        />
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-5">
            <span className="border border-[#2A7682] bg-[#185E69]/50 text-[#D8EBEE] text-xs px-3 py-1.5 rounded-full">
              {t.login.feature1}
            </span>
            <span className="border border-[#2A7682] bg-[#185E69]/50 text-[#D8EBEE] text-xs px-3 py-1.5 rounded-full">
              {t.login.feature2}
            </span>
            <span className="border border-[#2A7682] bg-[#185E69]/50 text-[#D8EBEE] text-xs px-3 py-1.5 rounded-full">
              {t.login.feature3}
            </span>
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
