'use client';

import React from 'react';
import {
  LayoutDashboardIcon,
  PackageIcon,
  ArchiveIcon,
  BoxesIcon,
  ArrowLeftRightIcon,
  HistoryIcon,
  FileBarChartIcon,
  UsersIcon,
  type IconProps,
} from '@/components/ui/Icons';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { useI18n } from '@/lib/i18n';

export type Role = 'admin' | 'staff' | 'viewer';
export type Page =
  | 'dashboard'
  | 'products'
  | 'archived'
  | 'categories'
  | 'stock'
  | 'transactions'
  | 'reports'
  | 'users';

export interface SidebarProps {
  currentPage: Page;
  onSelectPage: (page: Page) => void;
  role: Role;
  userEmail?: string;
  lowStockCount?: number;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
}

export const PAGE_NAMES_VI: Record<Page, string> = {
  dashboard: 'Tổng quan',
  products: 'Sản phẩm',
  archived: 'Kho lưu trữ',
  categories: 'Danh mục',
  stock: 'Nhập / Xuất kho',
  transactions: 'Lịch sử giao dịch',
  reports: 'Báo cáo tồn kho',
  users: 'Quản trị người dùng',
};

export const PAGE_NAMES_EN: Record<Page, string> = {
  dashboard: 'Overview',
  products: 'Products',
  archived: 'Archived Products',
  categories: 'Categories',
  stock: 'Stock In / Out',
  transactions: 'Transaction History',
  reports: 'Reports',
  users: 'User Management',
};

export const PAGE_NAMES: Record<Page, string> = PAGE_NAMES_EN;

export const ROLE_PERMISSIONS: Record<Role, Page[]> = {
  admin: [
    'dashboard',
    'products',
    'archived',
    'categories',
    'stock',
    'transactions',
    'reports',
    'users',
  ],
  staff: ['dashboard', 'products', 'stock', 'transactions'],
  viewer: ['dashboard', 'reports'],
};

export const ROLE_NAMES_VI: Record<Role, string> = {
  admin: 'Quản trị viên',
  staff: 'Nhân viên kho',
  viewer: 'Người xem báo cáo',
};

export const ROLE_NAMES_EN: Record<Role, string> = {
  admin: 'Administrator',
  staff: 'Warehouse Staff',
  viewer: 'Report Viewer',
};

export const ROLE_NAMES: Record<Role, string> = ROLE_NAMES_EN;

export const PAGE_ICONS: Record<Page, React.ComponentType<IconProps>> = {
  dashboard: LayoutDashboardIcon,
  products: PackageIcon,
  archived: ArchiveIcon,
  categories: BoxesIcon,
  stock: ArrowLeftRightIcon,
  transactions: HistoryIcon,
  reports: FileBarChartIcon,
  users: UsersIcon,
};

function getAvatarChar(r: Role) {
  switch (r) {
    case 'admin':
      return 'A';
    case 'staff':
      return 'S';
    case 'viewer':
    default:
      return 'V';
  }
}

interface SidebarContentProps {
  currentPage: Page;
  onSelectPage: (page: Page) => void;
  role: Role;
  userEmail?: string;
  lowStockCount: number;
  onAfterSelect?: () => void;
}

function SidebarContent({
  currentPage,
  onSelectPage,
  role,
  userEmail,
  lowStockCount,
  onAfterSelect,
}: SidebarContentProps) {
  const allowedPages = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.viewer;
  const { t } = useI18n();

  const getRoleTitle = (r: Role) => {
    switch (r) {
      case 'admin':
        return t.roles.adminTitle;
      case 'staff':
        return t.roles.staffTitle;
      case 'viewer':
      default:
        return t.roles.viewerTitle;
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#E7E9F1]">
      <div className="flex items-center gap-2.5 border-b border-[#CFD4E3] px-4 py-4">
        <span className="brand-icon inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#23204A] text-[#F6F7FB]">
          <BoxesIcon size={19} />
        </span>
        <div className="min-w-0 leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight text-[#181B2C]">
            Cloud<span className="text-[#4C3FB8]">Stock</span>
          </span>
          <span className="block truncate text-[10px] font-medium uppercase tracking-wider text-[#68708A]">
            {t.common.brandCaption}
          </span>
        </div>
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4"
      >
        {allowedPages.map((pageKey) => {
          const isActive = currentPage === pageKey;
          const showCount = pageKey === 'products' && lowStockCount > 0;
          const IconComponent = PAGE_ICONS[pageKey];
          const label = t.navigation[pageKey] || PAGE_NAMES[pageKey];

          return (
            <button
              key={pageKey}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-left text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4] ${
                isActive
                  ? 'border-[#CFD4E3] border-l-[3px] border-l-[#4C3FB8] bg-white font-semibold text-[#4C3FB8]'
                  : 'border-transparent font-normal text-[#474D66] hover:bg-[#DCE0EC] hover:text-[#181B2C]'
              }`}
              onClick={() => {
                onSelectPage(pageKey);
                onAfterSelect?.();
              }}
            >
              <span
                className={`nav-icon inline-flex shrink-0 items-center justify-center ${
                  isActive ? 'text-[#4C3FB8]' : 'text-[#68708A]'
                }`}
              >
                <IconComponent size={17} />
              </span>
              <span className="truncate">{label}</span>
              {showCount && (
                <span className="ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full border border-[#F6DB9E] bg-[#FEF6E6] px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums leading-none text-[#9A5508]">
                  {lowStockCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#CFD4E3] p-3">
        <div className="mb-2.5 flex items-center gap-2 rounded-md border border-[#B4E3CE] bg-[#E8F7F0] px-2.5 py-1.5 text-[11px] font-medium text-[#0F6E4A]">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#15803D]"
          />
          <span className="truncate">{t.common.systemOnline}</span>
        </div>

        <div className="flex items-center gap-2.5 rounded-md border border-[#CFD4E3] bg-white px-2.5 py-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#C7CCF4] bg-[#EEF0FC] text-xs font-semibold text-[#4C3FB8]">
            {getAvatarChar(role)}
          </span>
          <div className="min-w-0 leading-tight">
            <b className="block truncate text-xs font-semibold text-[#181B2C]">
              {getRoleTitle(role)}
            </b>
            <small className="block truncate text-[11px] text-[#68708A]">
              {userEmail || t.roles[role]}
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Sidebar({
  currentPage,
  onSelectPage,
  role,
  userEmail,
  lowStockCount = 0,
  mobileOpen = false,
  onMobileOpenChange,
}: SidebarProps) {
  return (
    <>
      <aside className="hidden w-[240px] shrink-0 border-r border-[#CFD4E3] bg-[#E7E9F1] lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <SidebarContent
          currentPage={currentPage}
          onSelectPage={onSelectPage}
          role={role}
          userEmail={userEmail}
          lowStockCount={lowStockCount}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          className="w-[260px] max-w-[85vw] border-r border-[#CFD4E3] bg-[#E7E9F1] p-0"
        >
          <SheetTitle className="sr-only">CloudStock Navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Primary workspace navigation menu
          </SheetDescription>
          <SidebarContent
            currentPage={currentPage}
            onSelectPage={onSelectPage}
            role={role}
            userEmail={userEmail}
            lowStockCount={lowStockCount}
            onAfterSelect={() => onMobileOpenChange?.(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
