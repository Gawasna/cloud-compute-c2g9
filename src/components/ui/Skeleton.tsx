'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
  className?: string;
  style?: React.CSSProperties;
}

export default function Skeleton({
  width = '100%',
  height = '1rem',
  borderRadius = '6px',
  className = '',
  style,
}: SkeletonProps) {
  return (
    <div
      className={cn('skeleton-shimmer rounded-md', className)}
      style={{
        width,
        height,
        borderRadius,
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export interface TableSkeletonProps {
  rows?: number;
  cols?: number;
  hasAvatar?: boolean;
  className?: string;
}

export function TableSkeleton({
  rows = 5,
  cols = 5,
  hasAvatar = true,
  className = '',
}: TableSkeletonProps) {
  const widths = ['75%', '50%', '85%', '60%', '40%'];

  return (
    <div className={cn('table-scroll w-full overflow-x-auto', className)} aria-busy="true">
      <table className="w-full border-collapse">
        <tbody>
          {Array.from({ length: rows }).map((_, rIdx) => (
            <tr key={`skel-row-${rIdx}`} className="border-b border-[#D9DDE9]">
              {Array.from({ length: cols }).map((_, cIdx) => (
                <td key={`skel-col-${cIdx}`} className="px-4 py-3">
                  {cIdx === 0 && hasAvatar ? (
                    <div className="flex items-center gap-2.5">
                      <Skeleton width={32} height={32} borderRadius={8} />
                      <div className="flex-1">
                        <Skeleton
                          width={widths[(rIdx + cIdx) % widths.length]}
                          height={14}
                          borderRadius={4}
                        />
                      </div>
                    </div>
                  ) : (
                    <Skeleton
                      width={widths[(rIdx + cIdx) % widths.length]}
                      height={14}
                      borderRadius={4}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface MetricCardSkeletonProps {
  className?: string;
}

export function MetricCardSkeleton({ className = '' }: MetricCardSkeletonProps) {
  return (
    <div
      className={cn(
        'metric flex flex-col gap-3 rounded-lg border border-[#D9DDE9] bg-white p-5',
        className
      )}
      aria-busy="true"
    >
      <Skeleton width="45%" height={13} borderRadius={4} />
      <Skeleton width="70%" height={28} borderRadius={6} />
      <Skeleton width="30%" height={12} borderRadius={4} />
    </div>
  );
}

export interface ChartSkeletonProps {
  height?: number;
  type?: 'bar' | 'donut';
  className?: string;
}

export function ChartSkeleton({
  height = 200,
  type = 'bar',
  className = '',
}: ChartSkeletonProps) {
  return (
    <div
      className={cn(
        'relative flex w-full items-center justify-center overflow-hidden rounded-lg border border-[#D9DDE9] bg-[#ECEEF5] p-5',
        className
      )}
      style={{ height: `${height}px` }}
      aria-busy="true"
    >
      {type === 'donut' ? (
        <div className="flex flex-col items-center gap-3.5">
          <div className="h-[120px] w-[120px] rounded-full border-[12px] border-[#D9DDE9] animate-pulse" />
          <div className="flex gap-3">
            <Skeleton width={60} height={12} borderRadius={4} />
            <Skeleton width={60} height={12} borderRadius={4} />
          </div>
        </div>
      ) : (
        <div className="flex h-full w-full items-end justify-between gap-3 py-2.5">
          {[40, 75, 55, 90, 65, 80, 50].map((h, i) => (
            <div key={`skel-bar-${i}`} className="flex h-full flex-1 items-end gap-1">
              <div
                className="skeleton-shimmer w-1/2 rounded-t-sm"
                style={{ height: `${h}%` }}
              />
              <div
                className="skeleton-shimmer w-1/2 rounded-t-sm"
                style={{ height: `${Math.round(h * 0.7)}%` }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
