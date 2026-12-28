'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';
import {
  PAGE_SIZE_OPTIONS,
  clampPage,
  getDisplayRange,
  getPaginationRange,
  getTotalPages,
} from '@/lib/utils/pagination';
import { useI18n } from '@/lib/i18n';
import { Button } from './button';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
  itemLabel?: string;
  loading?: boolean;
  className?: string;
}

export default function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  itemLabel,
  loading = false,
  className,
}: PaginationProps) {
  const { t, formatNumber, interpolate } = useI18n();
  const label = itemLabel ?? t.common.products;
  const totalPages = getTotalPages(total, pageSize);
  const safePage = clampPage(page, totalPages);
  const { start, end } = getDisplayRange(safePage, pageSize, total);
  const tokens = getPaginationRange(safePage, totalPages);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t border-[#D9DDE9] bg-[#ECEEF5]/50 px-4 py-3',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#474D66]">
        <span className="tabular-nums">
          {total > 0
            ? interpolate(t.pagination.showingRange, {
                start: formatNumber(start),
                end: formatNumber(end),
                total: formatNumber(total),
                label,
              })
            : interpolate(t.pagination.emptyRange, { label })}
        </span>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-2 text-xs text-[#68708A]">
            <span>{t.pagination.rowsPerPage}</span>
            <select
              value={pageSize}
              disabled={loading}
              aria-label={t.pagination.rowsPerPage}
              onChange={(e) => {
                const nextSize = Number(e.target.value);
                if (Number.isFinite(nextSize) && nextSize > 0) {
                  onPageSizeChange(nextSize);
                }
              }}
              className="h-8 rounded-md border border-[#D9DDE9] bg-white px-2 font-mono text-xs tabular-nums text-[#181B2C] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:border-[#6358D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <nav
        aria-label={t.pagination.navAria}
        className="flex flex-wrap items-center gap-1.5"
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading || safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="h-8 gap-1 border-[#D9DDE9] bg-white px-2.5 text-xs text-[#474D66] hover:bg-[#ECEEF5]"
        >
          <ChevronLeftIcon size={14} />
          <span className="hidden sm:inline">{t.common.previous}</span>
        </Button>

        {tokens.map((token, idx) =>
          token === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="inline-flex h-8 min-w-[28px] items-center justify-center px-1 text-xs text-[#68708A]"
            >
              ...
            </span>
          ) : (
            <Button
              key={token}
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              aria-current={token === safePage ? 'page' : undefined}
              aria-label={interpolate(t.pagination.pageAria, {
                page: formatNumber(token),
              })}
              onClick={() => onPageChange(token)}
              className={cn(
                'h-8 min-w-[32px] px-2 font-mono text-xs tabular-nums',
                token === safePage
                  ? 'border-[#4C3FB8] bg-[#4C3FB8] text-white hover:bg-[#3B3096] hover:text-white'
                  : 'border-[#D9DDE9] bg-white text-[#474D66] hover:bg-[#ECEEF5]'
              )}
            >
              {formatNumber(token)}
            </Button>
          )
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading || safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="h-8 gap-1 border-[#D9DDE9] bg-white px-2.5 text-xs text-[#474D66] hover:bg-[#ECEEF5]"
        >
          <span className="hidden sm:inline">{t.common.next}</span>
          <ChevronRightIcon size={14} />
        </Button>
      </nav>
    </div>
  );
}
