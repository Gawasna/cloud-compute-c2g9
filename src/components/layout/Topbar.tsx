'use client';

import React from 'react';
import { Menu } from 'lucide-react';
import {
  type Page,
  type Role,
  PAGE_NAMES,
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

  const getPageMeta = (p: Page, r: Role): { title: string; subtitle: string } => {
    switch (p) {
      case 'dashboard':
        return {
          title: t.topbar.welcomeGreeting,
          subtitle: t.topbar.subtext[r] || t.topbar.subtext.viewer,
        };
      case 'products':
        return { title: t.productsTab.title, subtitle: t.productsTab.desc };
      case 'archived':
        return { title: t.archivedTab.title, subtitle: t.archivedTab.desc };
      case 'categories':
        return { title: t.categoriesTab.title, subtitle: t.categoriesTab.desc };
      case 'stock':
        return { title: t.navigation.stock, subtitle: t.stockTab.intro };
      case 'transactions':
        return { title: t.transactionsTab.title, subtitle: t.transactionsTab.desc };
      case 'reports':
        return { title: t.reportsTab.title, subtitle: t.reportsTab.desc };
      case 'users':
        return { title: t.userManagement.title, subtitle: t.userManagement.desc };
      default:
        return { title: t.navigation[p] || PAGE_NAMES[p], subtitle: '' };
    }
  };

  const pageMeta = getPageMeta(currentPage, role);
  const effectiveAlertCount = alertItems.length > 0 ? alertItems.length : lowStockCount;
  const visibleAlerts = alertItems.slice(0, 6);

  return (
    <header className="sticky top-0 z-30 border-b border-[#D9DDE9] bg-white">
      <div className="flex min-h-[60px] w-full items-center justify-between gap-3 px-3 py-2.5 md:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#D9DDE9] bg-white text-[#474D66] transition-colors duration-150 hover:border-[#BAC1D6] hover:bg-[#ECEEF5] hover:text-[#181B2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4] lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold leading-tight tracking-tight text-[#181B2C]">
              {pageMeta.title}
            </h1>
            {pageMeta.subtitle && (
              <p className="hidden truncate text-xs text-[#68708A] sm:block">
                {pageMeta.subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <LanguageSwitcher />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="bell relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#D9DDE9] bg-white text-[#474D66] transition-colors duration-150 hover:border-[#BAC1D6] hover:bg-[#ECEEF5] hover:text-[#181B2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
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
                <span className="font-mono text-[11px] font-semibold tabular-nums text-[#474D66]">
                  {effectiveAlertCount}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              {visibleAlerts.length === 0 ? (
                <div className="px-3 py-5 text-center text-xs text-[#68708A]">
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
                            <div className="truncate text-xs font-medium text-[#181B2C]">
                              {item.name}
                            </div>
                            <div className="font-mono text-[11px] tabular-nums text-[#68708A]">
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
                    className="justify-center text-xs font-medium text-[#4C3FB8]"
                  >
                    {t.navigation.products}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-[#D9DDE9] bg-white px-3 text-xs font-medium text-[#474D66] transition-colors duration-150 hover:border-[#BAC1D6] hover:bg-[#ECEEF5] hover:text-[#181B2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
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
