'use client';

import React, { useState, type ReactNode } from 'react';
import Sidebar, { type Page, type Role } from './Sidebar';
import Topbar, { type AlertItem } from './Topbar';
import { I18nProvider, useI18n } from '@/lib/i18n';

export interface AppShellProps {
  currentPage: Page;
  onSelectPage: (page: Page) => void;
  role: Role;
  userEmail?: string;
  lowStockCount?: number;
  alertItems?: AlertItem[];
  onLogout: () => void;
  children: ReactNode;
}

function AppShellInner({
  currentPage,
  onSelectPage,
  role,
  userEmail,
  lowStockCount = 0,
  alertItems = [],
  onLogout,
  children,
}: AppShellProps) {
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-[#F4F5F8] text-[#181B2C]">
      <Sidebar
        currentPage={currentPage}
        onSelectPage={onSelectPage}
        role={role}
        userEmail={userEmail}
        lowStockCount={lowStockCount}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <Topbar
          currentPage={currentPage}
          role={role}
          lowStockCount={lowStockCount}
          alertItems={alertItems}
          onNavigateTab={onSelectPage}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onLogout={onLogout}
        />

        <div className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 md:px-6 lg:px-8">
          {children}
        </div>

        <footer className="border-t border-[#D9DDE9] px-4 py-4 text-center text-xs text-[#68708A] md:px-6 lg:px-8">
          {t.footer.copyright}
        </footer>
      </main>
    </div>
  );
}

export default function AppShell(props: AppShellProps) {
  return (
    <I18nProvider>
      <AppShellInner {...props} />
    </I18nProvider>
  );
}
