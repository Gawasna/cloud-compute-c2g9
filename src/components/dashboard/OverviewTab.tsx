'use client';

import React, { useMemo, useState } from 'react';
import type { Role } from '@/components/layout/Sidebar';
import {
  MetricCard,
  StockBadge,
  Skeleton,
  TableSkeleton,
  ChartSkeleton,
  ProductImage,
} from '@/components/ui';
import {
  PackageIcon,
  ArchiveIcon,
  AlertTriangleIcon,
  BanIcon,
  ExternalLinkIcon,
  ChevronDownIcon,
} from '@/components/ui/Icons';
import { MovementTrendChart, StockDistributionChart } from '@/components/charts';
import { useI18n } from '@/lib/i18n';
import type { Product, ApiDashboard } from './types';

export interface OverviewTabProps {
  role: Role;
  loading: boolean;
  products: Product[];
  dashboardStats: ApiDashboard | null;
  onNavigateTab: (tab: 'products' | 'reports') => void;
}

export default function OverviewTab({
  role,
  loading,
  products,
  dashboardStats,
  onNavigateTab,
}: OverviewTabProps) {
  const { t, locale, formatNumber, formatWeekday } = useI18n();
  const [periodDays, setPeriodDays] = useState<7 | 14 | 30>(7);
  const [movementType, setMovementType] = useState<'all' | 'in' | 'out'>('all');

  const lowCount = products.filter((p) => p.stock > 0 && p.stock < p.minimum).length;
  const outCount = products.filter((p) => p.stock === 0).length;
  const inStockCount = Math.max(0, products.length - lowCount - outCount);
  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);

  const recentProducts = products.slice(0, 6);

  const movementTrendPoints = useMemo(() => {
    return Array.from({ length: periodDays }, (_, i) => {
      const day = new Date();
      day.setDate(day.getDate() - (periodDays - 1) + i);
      const sameDay = (v: string) =>
        new Date(v).toDateString() === day.toDateString();
      const daily = (dashboardStats?.history || []).filter((tItem) =>
        sameDay(tItem.day)
      );
      const ins = daily
        .filter((tItem) => tItem.type === 'IN')
        .reduce((s, tItem) => s + Number(tItem.quantity), 0);
      const outs = daily
        .filter((tItem) => tItem.type === 'OUT')
        .reduce((s, tItem) => s + Number(tItem.quantity), 0);

      const label =
        periodDays === 7
          ? formatWeekday(day)
          : `${day.getDate()}/${day.getMonth() + 1}`;

      return {
        period: day.toISOString(),
        label,
        inbound: movementType === 'out' ? 0 : ins,
        outbound: movementType === 'in' ? 0 : outs,
      };
    });
  }, [dashboardStats?.history, formatWeekday, periodDays, movementType]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          <>
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="flex flex-col gap-3 rounded-[8px] border border-[#CDD9DC] bg-white p-4"
              >
                <Skeleton height={16} width="45%" />
                <Skeleton height={28} width="55%" />
                <Skeleton height={12} width="65%" />
              </div>
            ))}
          </>
        ) : (
          <>
            <MetricCard
              title={t.overview.totalProducts}
              value={formatNumber(products.length)}
              changeText={t.overview.totalProductsSub}
              changeType="positive"
              icon={<PackageIcon size={18} />}
            />
            <MetricCard
              title={t.overview.totalStockUnits}
              value={formatNumber(totalUnits)}
              changeText={t.overview.totalStockUnitsSub}
              changeType="positive"
              icon={<ArchiveIcon size={18} />}
            />
            <MetricCard
              title={t.overview.lowStockAlert}
              value={formatNumber(lowCount)}
              changeText={t.overview.lowStockAlertSub}
              changeType={lowCount > 0 ? 'negative' : 'neutral'}
              icon={<AlertTriangleIcon size={18} />}
            />
            <MetricCard
              title={t.overview.outOfStock}
              value={formatNumber(outCount)}
              changeText={t.overview.outOfStockSub}
              changeType={outCount > 0 ? 'negative' : 'neutral'}
              icon={<BanIcon size={18} />}
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
        <section className="flex flex-col rounded-[8px] border border-[#CDD9DC] bg-white p-4">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[#13262A]">
                {t.overview.movementTrends}
              </h2>
              <p className="mt-0.5 text-[12px] text-[#5E747A]">
                {t.overview.movementTrendsSub}
              </p>
            </div>
            <div className="relative inline-flex items-center">
              <select
                value={periodDays}
                onChange={(e) => setPeriodDays(Number(e.target.value) as 7 | 14 | 30)}
                className="h-8 appearance-none rounded-[6px] border border-[#CDD9DC] bg-white pl-2.5 pr-7 text-[12px] font-medium text-[#13262A] transition-colors duration-150 hover:border-[#A7BCC2] focus:border-[#0F6A73] focus:outline-none focus:ring-2 focus:ring-[#148590]/30"
                aria-label={locale === 'vi' ? 'Chọn khoảng thời gian xu hướng' : 'Select trend period'}
              >
                <option value={7}>{locale === 'vi' ? '7 ngày' : '7 Days'}</option>
                <option value={14}>{locale === 'vi' ? '14 ngày' : '14 Days'}</option>
                <option value={30}>{locale === 'vi' ? '30 ngày' : '30 Days'}</option>
              </select>
              <span className="pointer-events-none absolute right-2 text-[#5E747A]">
                <ChevronDownIcon size={13} />
              </span>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMovementType((curr) => (curr === 'in' ? 'all' : 'in'))}
              aria-pressed={movementType === 'in'}
              className={`inline-flex cursor-pointer select-none items-center gap-1.5 rounded-[6px] border px-2 py-1 text-[12px] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#148590]/40 ${
                movementType === 'in'
                  ? 'border-[#A9D2D6] bg-[#E3F1F2] font-semibold text-[#0F6A73]'
                  : 'border-[#CDD9DC] bg-white font-medium text-[#3B5258] hover:border-[#A7BCC2]'
              } ${movementType === 'out' ? 'opacity-45' : 'opacity-100'}`}
              title={locale === 'vi' ? 'Nhấn để lọc Nhập kho' : 'Click to filter Inbound'}
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#0F6A73]" aria-hidden="true" />
              <span>{t.common.inbound}</span>
            </button>
            <button
              type="button"
              onClick={() => setMovementType((curr) => (curr === 'out' ? 'all' : 'out'))}
              aria-pressed={movementType === 'out'}
              className={`inline-flex cursor-pointer select-none items-center gap-1.5 rounded-[6px] border px-2 py-1 text-[12px] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#148590]/40 ${
                movementType === 'out'
                  ? 'border-[#F6DB9E] bg-[#FEF6E6] font-semibold text-[#9A5508]'
                  : 'border-[#CDD9DC] bg-white font-medium text-[#3B5258] hover:border-[#A7BCC2]'
              } ${movementType === 'in' ? 'opacity-45' : 'opacity-100'}`}
              title={locale === 'vi' ? 'Nhấn để lọc Xuất kho' : 'Click to filter Outbound'}
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#D97706]" aria-hidden="true" />
              <span>{t.common.outbound}</span>
            </button>
          </div>

          {loading ? (
            <ChartSkeleton height={220} type="bar" />
          ) : (
            <MovementTrendChart
              data={movementTrendPoints}
              height={220}
              inboundLabel={t.common.inbound}
              outboundLabel={t.common.outbound}
              emptyText={t.overview.noProducts || 'No transaction history in this period'}
            />
          )}
        </section>

        <section className="flex flex-col rounded-[8px] border border-[#CDD9DC] bg-white p-4">
          <div className="mb-3">
            <h2 className="text-[15px] font-semibold tracking-tight text-[#13262A]">
              {t.overview.stockDistribution}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#5E747A]">
              {t.overview.stockDistributionSub}
            </p>
          </div>

          <div className="flex flex-1 items-center justify-center">
            {loading ? (
              <ChartSkeleton height={230} type="donut" />
            ) : (
              <StockDistributionChart
                inStockCount={inStockCount}
                lowStockCount={lowCount}
                outOfStockCount={outCount}
                totalProducts={products.length}
                height={180}
                showLegend={true}
              />
            )}
          </div>
        </section>
      </div>

      <section className="rounded-[8px] border border-[#CDD9DC] bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#CDD9DC] px-4 py-3.5">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-[#13262A]">
              {t.overview.catalogTitle}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#5E747A]">
              {t.overview.catalogSub}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab(role === 'viewer' ? 'reports' : 'products')}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#CDD9DC] bg-white px-3 text-[12px] font-medium text-[#13262A] transition-colors duration-150 hover:border-[#A7BCC2] hover:bg-[#E8EFF1] focus:outline-none focus:ring-2 focus:ring-[#148590]/40"
          >
            <span>{role === 'viewer' ? t.overview.viewReports : t.overview.viewAll}</span>
            <ExternalLinkIcon size={13} />
          </button>
        </div>

        {loading ? (
          <div className="p-4">
            <TableSkeleton rows={4} cols={6} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#CDD9DC] bg-[#E8EFF1]">
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5E747A]">
                    {t.common.productName}
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5E747A]">
                    {t.common.sku}
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5E747A]">
                    {t.common.category}
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5E747A]">
                    {t.common.stock}
                  </th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5E747A]">
                    {t.common.threshold}
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5E747A]">
                    {t.common.status}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CDD9DC]">
                {recentProducts.map((p) => (
                  <tr
                    key={p.id}
                    className="transition-colors duration-150 hover:bg-[#E8EFF1]/60"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <ProductImage src={p.imageUrl} alt={p.name} category={p.category} size="sm" />
                        <strong className="font-medium text-[#13262A]">{p.name}</strong>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[12px] text-[#3B5258] tabular-nums">
                      {p.sku}
                    </td>
                    <td className="px-4 py-2.5 text-[#3B5258]">{p.category}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-medium text-[#13262A] tabular-nums">
                      {formatNumber(p.stock)}{' '}
                      <span className="font-sans text-[12px] font-normal text-[#5E747A]">
                        {p.unit.toLowerCase()}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-[#3B5258] tabular-nums">
                      {formatNumber(p.minimum)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StockBadge stock={p.stock} minimum={p.minimum} />
                    </td>
                  </tr>
                ))}
                {recentProducts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[13px] text-[#5E747A]">
                      {t.overview.noProducts}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
