'use client';

import React from 'react';
import { Menu } from 'lucide-react';
import {
  type Page,
  type Role,
  PAGE_NAMES,
  ROLE_NAMES,
} from './Sidebar';
import { BellIcon, LogOutIcon, AlertTriangleIcon, BanIcon } from '@/components/ui/Icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useI18n, LanguageSwitcher } from '@/lib/i18n';

export interface AlertItem {
  id: string;
  sku: string;
  name: string;
  stock: number;
  minimum: number;
}

export interface TopbarProps {
  currentPage: Page;
  role: Role;
  lowStockCount?: number;
  alertItems?: AlertItem[];
  onNavigateTab?: (page: Page) => void;
  onOpenMobileMenu?: () => void;
  onLogout: () => void;
}

export default function Topbar({
  currentPage,
  role,
  lowStockCount = 0,
  alertItems = [],
  onNavigateTab,
  onOpenMobileMenu,
  onLogout,
}: TopbarProps) {
  const { t } = useI18n();

  const getSubtext = (r: Role) => {
    return t.topbar.subtext[r] || t.topbar.subtext.viewer;
  };

  const getPageHeading = (p: Page) => {
    if (p === 'dashboard') {
      return t.topbar.welcomeGreeting;
    }
    return t.navigation[p] || PAGE_NAMES[p];
  };

  const pageNavName = (t.navigation[currentPage] || PAGE_NAMES[currentPage] || '').toUpperCase();
  const effectiveAlertCount = alertItems.length > 0 ? alertItems.length : lowStockCount;
  const visibleAlerts = alertItems.slice(0, 6);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6EBF2] bg-white">
      <div className="mx-auto flex min-h-[68px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-3 md:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E6EBF2] bg-white text-[#475569] transition-colors duration-150 hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#1E293B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              {t.topbar.systemTitle} / {pageNavName}
            </div>
            <h1 className="truncate text-lg font-semibold leading-tight tracking-tight text-[#1E293B]">
              {getPageHeading(currentPage)}
            </h1>
            <p className="hidden truncate text-xs text-[#64748B] sm:block">
              {getSubtext(role)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <LanguageSwitcher />

          <div className="hidden flex-col items-end border-r border-[#E6EBF2] pr-3 leading-tight md:flex">
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
              {t.topbar.roleLabel}
            </span>
            <strong className="text-xs font-semibold text-[#1E293B]">
              {t.roles[role] || ROLE_NAMES[role]}
            </strong>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="bell relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E6EBF2] bg-white text-[#475569] transition-colors duration-150 hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#1E293B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
                title={t.topbar.alertTooltip}
                aria-label={t.topbar.alertTooltip}
              >
                <BellIcon size={17} />
                {effectiveAlertCount > 0 && (
                  <i className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full border border-[#FEE2E2] bg-[#FEF2F2] px-1 font-mono text-[10px] font-semibold not-italic tabular-nums leading-[16px] text-[#DC2626]">
                    {effectiveAlertCount}
                  </i>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-1.5">
              <DropdownMenuLabel className="flex items-center justify-between px-2 py-1.5">
                <span>{t.topbar.alertTooltip}</span>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-[#475569]">
                  {effectiveAlertCount}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              {visibleAlerts.length === 0 ? (
                <div className="px-3 py-5 text-center text-xs text-[#64748B]">
                  {effectiveAlertCount > 0
                    ? `${effectiveAlertCount} ${t.common.items}`
                    : 'All inventory levels are healthy.'}
                </div>
              ) : (
                <div className="flex max-h-64 flex-col gap-0.5 overflow-y-auto">
                  {visibleAlerts.map((item) => {
                    const isOut = item.stock === 0;
                    return (
                      <DropdownMenuItem
                        key={item.id}
                        onSelect={() => onNavigateTab?.('products')}
                        className="flex items-start justify-between gap-2 rounded-md px-2 py-2"
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          <span
                            className={`mt-0.5 inline-flex shrink-0 items-center justify-center ${
                              isOut ? 'text-[#DC2626]' : 'text-[#B45309]'
                            }`}
                          >
                            {isOut ? (
                              <BanIcon size={14} />
                            ) : (
                              <AlertTriangleIcon size={14} />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-medium text-[#1E293B]">
                              {item.name}
                            </div>
                            <div className="font-mono text-[11px] tabular-nums text-[#64748B]">
                              {item.sku}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums leading-none ${
                            isOut
                              ? 'border-[#FEE2E2] bg-[#FEF2F2] text-[#DC2626]'
                              : 'border-[#FEF3C7] bg-[#FFFBEB] text-[#B45309]'
                          }`}
                        >
                          {item.stock}/{item.minimum}
                        </span>
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              )}

              {onNavigateTab && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => onNavigateTab('products')}
                    className="justify-center text-xs font-medium text-[#2563EB]"
                  >
                    {t.navigation.products}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-[#E6EBF2] bg-white px-3 text-xs font-medium text-[#475569] transition-colors duration-150 hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#1E293B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
            onClick={onLogout}
            title={t.common.logout}
            aria-label={t.common.logout}
          >
            <LogOutIcon size={15} />
            <span className="hidden sm:inline">{t.common.logout}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
