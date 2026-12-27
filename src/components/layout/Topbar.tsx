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
    <header className="sticky top-0 z-30 border-b border-[#CDD9DC] bg-white">
      <div className="mx-auto flex min-h-[68px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-3 md:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#CDD9DC] bg-white text-[#3B5258] transition-colors duration-150 hover:border-[#A7BCC2] hover:bg-[#E8EFF1] hover:text-[#13262A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#148590] lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#5E747A]">
              {t.topbar.systemTitle} / {pageNavName}
            </div>
            <h1 className="truncate text-[24px] font-bold leading-tight tracking-tight text-[#13262A]">
              {getPageHeading(currentPage)}
            </h1>
            <p className="hidden truncate text-xs text-[#5E747A] sm:block">
              {getSubtext(role)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <LanguageSwitcher />

          <div className="hidden flex-col items-end border-r border-[#CDD9DC] pr-3 leading-tight md:flex">
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#5E747A]">
              {t.topbar.roleLabel}
            </span>
            <strong className="text-xs font-semibold text-[#13262A]">
              {t.roles[role] || ROLE_NAMES[role]}
            </strong>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="bell relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#CDD9DC] bg-white text-[#3B5258] transition-colors duration-150 hover:border-[#A7BCC2] hover:bg-[#E8EFF1] hover:text-[#13262A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#148590]"
                title={t.topbar.alertTooltip}
                aria-label={t.topbar.alertTooltip}
              >
                <BellIcon size={17} />
                {effectiveAlertCount > 0 && (
                  <i className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full border border-[#F8C9C9] bg-[#FEEEEE] px-1 font-mono text-[10px] font-semibold not-italic tabular-nums leading-[16px] text-[#B91C1C]">
                    {effectiveAlertCount}
                  </i>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-1.5">
              <DropdownMenuLabel className="flex items-center justify-between px-2 py-1.5">
                <span>{t.topbar.alertTooltip}</span>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-[#3B5258]">
                  {effectiveAlertCount}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              {visibleAlerts.length === 0 ? (
                <div className="px-3 py-5 text-center text-xs text-[#5E747A]">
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
                              isOut ? 'text-[#B91C1C]' : 'text-[#9A5508]'
                            }`}
                          >
                            {isOut ? (
                              <BanIcon size={14} />
                            ) : (
                              <AlertTriangleIcon size={14} />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-medium text-[#13262A]">
                              {item.name}
                            </div>
                            <div className="font-mono text-[11px] tabular-nums text-[#5E747A]">
                              {item.sku}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums leading-none ${
                            isOut
                              ? 'border-[#F8C9C9] bg-[#FEEEEE] text-[#B91C1C]'
                              : 'border-[#F6DB9E] bg-[#FEF6E6] text-[#9A5508]'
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
                    className="justify-center text-xs font-medium text-[#0F6A73]"
                  >
                    {t.navigation.products}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-[#CDD9DC] bg-white px-3 text-xs font-medium text-[#3B5258] transition-colors duration-150 hover:border-[#A7BCC2] hover:bg-[#E8EFF1] hover:text-[#13262A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#148590]"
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
