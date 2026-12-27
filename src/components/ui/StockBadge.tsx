'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';

export interface StockBadgeProps {
  stock: number;
  minimum: number;
  lang?: 'en' | 'vi';
  className?: string;
}

export function getStockStatus(stock: number, minimum: number, lang: 'en' | 'vi' = 'vi'): {
  label: string;
  variant: 'danger' | 'warning' | 'success';
} {
  // Backward-compatible localization: support both English (Issue #19) and Vietnamese ('Hết hàng', 'Sắp hết', 'Còn hàng')
  if (stock === 0) {
    return { label: lang === 'vi' ? 'Hết hàng' : 'Out of Stock', variant: 'danger' };
  }
  if (stock < minimum) {
    return { label: lang === 'vi' ? 'Sắp hết' : 'Low Stock', variant: 'warning' };
  }
  return { label: lang === 'vi' ? 'Còn hàng' : 'In Stock', variant: 'success' };
}

const VARIANT_STYLES: Record<'danger' | 'warning' | 'success', string> = {
  danger: 'bg-[#FEEEEE] text-[#B91C1C] border border-[#F8C9C9]',
  warning: 'bg-[#FEF6E6] text-[#9A5508] border border-[#F6DB9E]',
  success: 'bg-[#E8F7F0] text-[#0F6E4A] border border-[#B4E3CE]',
};

const DOT_STYLES: Record<'danger' | 'warning' | 'success', string> = {
  danger: 'bg-[#B91C1C]',
  warning: 'bg-[#9A5508]',
  success: 'bg-[#0F6E4A]',
};

export default function StockBadge({ stock, minimum, lang, className = '' }: StockBadgeProps) {
  const { locale } = useI18n();
  const effectiveLang = lang || locale || 'vi';
  const { label, variant } = getStockStatus(stock, minimum, effectiveLang);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors duration-150',
        VARIANT_STYLES[variant],
        className
      )}
    >
      <span
        className={cn('h-1.5 w-1.5 rounded-full shrink-0', DOT_STYLES[variant])}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
