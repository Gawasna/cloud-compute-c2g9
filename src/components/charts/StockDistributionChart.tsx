'use client';

import React, { useSyncExternalStore, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Sector,
} from 'recharts';
import type { PieSectorDataItem } from 'recharts';
import { THEME_COLORS, CHART_COLORS } from '@/lib/theme/tokens';
import { useI18n } from '@/lib/i18n';
import CustomChartTooltip from './CustomChartTooltip';

const emptySubscribe = () => () => {};
function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export interface StockDistributionChartProps {
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalProducts?: number;
  height?: number;
  showLegend?: boolean;
  centerLabel?: string;
}

const renderActiveShape = (props: unknown) => {
  const p = props as PieSectorDataItem;
  const {
    cx = 0,
    cy = 0,
    innerRadius = 0,
    outerRadius = 0,
    startAngle = 0,
    endAngle = 0,
    fill = '',
  } = p;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={Number(innerRadius) - 1.5}
        outerRadius={Number(outerRadius) + 3.5}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        style={{
          transition: 'opacity 150ms ease',
        }}
      />
    </g>
  );
};

export default function StockDistributionChart({
  inStockCount,
  lowStockCount,
  outOfStockCount,
  totalProducts,
  height = 190,
  showLegend = true,
  centerLabel,
}: StockDistributionChartProps) {
  const isClient = useIsClient();
  const { t, locale, formatNumber } = useI18n();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const total = totalProducts ?? inStockCount + lowStockCount + outOfStockCount;
  const resolvedCenterLabel = centerLabel ?? (locale === 'vi' ? 'sản phẩm' : 'items');

  const data = [
    {
      name: t?.common?.inStock || 'In Stock',
      value: inStockCount,
      color: CHART_COLORS.inStock,
      percent: total > 0 ? inStockCount / total : 0,
    },
    {
      name: t?.common?.lowStock || 'Low Stock',
      value: lowStockCount,
      color: CHART_COLORS.lowStock,
      percent: total > 0 ? lowStockCount / total : 0,
    },
    {
      name: t?.common?.outOfStock || 'Out of Stock',
      value: outOfStockCount,
      color: CHART_COLORS.outOfStock,
      percent: total > 0 ? outOfStockCount / total : 0,
    },
  ];

  const isEmpty = total === 0;
  const displayData = isEmpty
    ? [{ name: 'No Data', value: 1, color: THEME_COLORS.border, percent: 0 }]
    : data.filter((item) => item.value > 0);

  if (!isClient) {
    return (
      <div
        className="flex w-full items-center justify-center rounded-[6px] border border-[#CDD9DC] bg-[#E8EFF1] text-[12px] text-[#5E747A]"
        style={{ height: `${height + (showLegend ? 40 : 0)}px` }}
      >
        <span>Loading stock distribution...</span>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center">
      <div
        className="relative w-full max-w-[220px]"
        style={{ height: `${height}px` }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            {!isEmpty && (
              <Tooltip content={<CustomChartTooltip valueSuffix="items" />} />
            )}
            <Pie
              data={displayData}
              cx="50%"
              cy="50%"
              innerRadius="65%"
              outerRadius="85%"
              paddingAngle={isEmpty ? 0 : 2.5}
              dataKey="value"
              activeShape={renderActiveShape}
              animationDuration={600}
            >
              {displayData.map((entry, index) => {
                const isHovered = hoveredIndex === index;
                const isDimmed = hoveredIndex !== null && !isHovered;
                return (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    stroke={THEME_COLORS.surface}
                    strokeWidth={2}
                    opacity={isDimmed ? 0.4 : 1}
                    style={{
                      cursor: isEmpty ? 'default' : 'pointer',
                      outline: 'none',
                      transition: 'opacity 150ms ease',
                    }}
                  />
                );
              })}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-[22px] font-bold leading-none tracking-tight text-[#13262A] tabular-nums">
            {formatNumber ? formatNumber(total) : total.toLocaleString('en-US')}
          </span>
          <span className="mt-1 text-[11px] font-medium text-[#5E747A]">
            {resolvedCenterLabel}
          </span>
        </div>
      </div>

      {showLegend && (
        <div className="chart-donut-legend mt-3 flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-[#CDD9DC] pt-3">
          {data.map((item, idx) => (
            <button
              key={item.name}
              type="button"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              onFocus={() => setHoveredIndex(idx)}
              onBlur={() => setHoveredIndex(null)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-1 py-0.5 text-[12px] transition-opacity duration-150 focus:outline-none focus:ring-2 focus:ring-[#148590]/40 ${
                hoveredIndex !== null && hoveredIndex !== idx ? 'opacity-45' : 'opacity-100'
              }`}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="font-medium text-[#3B5258]">{item.name}</span>
              <strong className="font-mono font-semibold text-[#13262A] tabular-nums">
                {formatNumber ? formatNumber(item.value) : item.value.toLocaleString('en-US')}
              </strong>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
