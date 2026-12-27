'use client';

import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import MovementChart from '@/components/MovementChart';
import { apiRequest, downloadReportCsv, type LowStockItem, type ApiDashboard } from '@/lib/api/cloudstock';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from '@/components/ui';
import { DownloadIcon } from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';
import type { Product } from './types';

export interface ReportsTabProps {
  products?: Product[];
  dashboardStats?: ApiDashboard | null;
}

// Prepend UTF-8 BOM ('\uFEFF') for Vietnamese Excel compatibility in reports
export const CSV_UTF8_BOM = '\uFEFF';

type Summary = ApiDashboard['summary'];

export default function ReportsTab(_props?: ReportsTabProps) {
  void _props;
  const { t, locale, formatCurrency, formatNumber } = useI18n();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [alerts, setAlerts] = useState<LowStockItem[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiRequest<Summary>('/reports/overview'),
      apiRequest<LowStockItem[]>('/reports/low-stock'),
    ])
      .then(([s, a]) => {
        if (active) {
          setSummary(s);
          setAlerts(a);
        }
      })
      .catch((e) => {
        if (active) {
          setError(
            e instanceof Error
              ? e.message
              : locale === 'vi'
                ? 'Không thể tải dữ liệu báo cáo.'
                : 'Unable to load report data.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  const download = async (kind: 'inventory' | 'low-stock' | 'movements') => {
    setDownloading(kind);
    setError('');
    try {
      await downloadReportCsv(kind, locale);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : locale === 'vi'
            ? 'Không thể xuất tệp CSV.'
            : 'Unable to export CSV'
      );
    } finally {
      setDownloading(null);
    }
  };

  const lowStockCount = summary?.low_stock ?? 0;
  const outOfStockCount = summary?.out_of_stock ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#1E293B]">
            {t.reportsTab.title}
          </h2>
          <p className="text-sm text-[#64748B]">{t.reportsTab.desc}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={Boolean(downloading)}
            aria-busy={downloading === 'inventory'}
            onClick={() => void download('inventory')}
          >
            {downloading === 'inventory' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <DownloadIcon size={14} />
            )}
            <span>{t.reportsTab.inventoryCsv}</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={Boolean(downloading)}
            aria-busy={downloading === 'movements'}
            onClick={() => void download('movements')}
          >
            {downloading === 'movements' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <DownloadIcon size={14} />
            )}
            <span>{t.reportsTab.movementsCsv}</span>
          </Button>
        </div>
      </div>

      {error && (
        <div
          className="rounded-lg border border-[#FEE2E2] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5 hover:border-[#CBD5E1]">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              {t.reportsTab.valuation}
            </span>
            <div className="flex justify-end">
              {loading ? (
                <Skeleton height={30} width={150} borderRadius={6} />
              ) : (
                <b className="text-right font-mono text-[26px] font-bold leading-tight tracking-[-0.03em] tabular-nums text-[#1E293B]">
                  {formatCurrency(Number(summary?.inventory_value || 0))}
                </b>
              )}
            </div>
            <small className="text-xs text-[#64748B]">{t.reportsTab.valuationSub}</small>
          </div>
        </Card>

        <Card className="p-5 hover:border-[#CBD5E1]">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              {t.overview.lowStockAlert}
            </span>
            <div className="flex justify-end">
              {loading ? (
                <Skeleton height={30} width={64} borderRadius={6} />
              ) : (
                <b
                  className={
                    'text-right font-mono text-[26px] font-bold leading-tight tracking-[-0.03em] tabular-nums ' +
                    (lowStockCount > 0 ? 'text-[#B45309]' : 'text-[#1E293B]')
                  }
                >
                  {formatNumber(lowStockCount)}
                </b>
              )}
            </div>
            <small className="text-xs text-[#64748B]">{t.overview.lowStockAlertSub}</small>
          </div>
        </Card>

        <Card className="p-5 hover:border-[#CBD5E1]">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              {t.overview.outOfStock}
            </span>
            <div className="flex justify-end">
              {loading ? (
                <Skeleton height={30} width={64} borderRadius={6} />
              ) : (
                <b
                  className={
                    'text-right font-mono text-[26px] font-bold leading-tight tracking-[-0.03em] tabular-nums ' +
                    (outOfStockCount > 0 ? 'text-[#DC2626]' : 'text-[#1E293B]')
                  }
                >
                  {formatNumber(outOfStockCount)}
                </b>
              )}
            </div>
            <small className="text-xs text-[#64748B]">{t.overview.outOfStockSub}</small>
          </div>
        </Card>
      </div>

      <MovementChart title={t.reportsTab.chartTitle} />

      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 border-b border-[#E6EBF2] sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>{t.reportsTab.alertsTitle}</CardTitle>
            <CardDescription>{t.reportsTab.alertsSub}</CardDescription>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={Boolean(downloading)}
            aria-busy={downloading === 'low-stock'}
            onClick={() => void download('low-stock')}
          >
            {downloading === 'low-stock' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <DownloadIcon size={14} />
            )}
            <span>{t.reportsTab.lowStockCsv}</span>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4">
              <TableSkeleton rows={4} cols={6} hasAvatar={false} />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-[#F8FAFC]">
                  <TableHead>{t.common.sku}</TableHead>
                  <TableHead>{t.common.productName}</TableHead>
                  <TableHead className="text-right">{t.common.stock}</TableHead>
                  <TableHead className="text-right">{t.common.threshold}</TableHead>
                  <TableHead className="text-right">{t.reportsTab.shortage}</TableHead>
                  <TableHead>{t.common.status}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-[#475569]">
                      {p.sku}
                    </TableCell>
                    <TableCell className="font-medium text-[#1E293B]">
                      {locale === 'vi' ? p.name : p.name_en?.trim() || p.name}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-[#1E293B]">
                      {formatNumber(p.stock_quantity)}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-[#64748B]">
                      {formatNumber(p.minimum_stock)}
                    </TableCell>
                    <TableCell
                      className={
                        'text-right font-mono font-semibold tabular-nums ' +
                        (p.status === 'OUT' ? 'text-[#DC2626]' : 'text-[#B45309]')
                      }
                    >
                      {formatNumber(p.shortage)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant={p.status === 'OUT' ? 'destructive' : 'warning'}>
                        {p.status === 'OUT' ? t.common.outOfStock : t.common.lowStock}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {!alerts.length && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-[#64748B]">
                      {t.reportsTab.emptyAlerts}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
