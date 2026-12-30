'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import MovementChart from '@/components/MovementChart';
import { apiRequest, downloadReportCsv, type LowStockItem, type ApiDashboard } from '@/lib/api/cloudstock';
import { compareTimestampsNowFirst, paginateArray } from '@/lib/utils/pagination';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Pagination,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from '@/components/ui';
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  DownloadIcon,
} from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';

type Summary = ApiDashboard['summary'];

export default function InventoryReports() {
  const { t, locale, formatCurrency, formatNumber, formatDate, interpolate } = useI18n();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [alerts, setAlerts] = useState<LowStockItem[]>([]);
  const [alertSort, setAlertSort] = useState<'priority' | 'latest' | 'oldest'>('priority');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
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

  const sortedAlerts = useMemo(() => {
    if (alertSort === 'priority') return alerts;
    const list = [...alerts];
    list.sort((a, b) => {
      const timeCmp = compareTimestampsNowFirst(
        a.updated_at,
        b.updated_at,
        alertSort === 'latest' ? 'desc' : 'asc'
      );
      if (timeCmp !== 0) {
        return timeCmp;
      }
      return a.sku.localeCompare(b.sku);
    });
    return list;
  }, [alerts, alertSort]);

  const lowStockCount = summary?.low_stock ?? 0;
  const outOfStockCount = summary?.out_of_stock ?? 0;
  const paginatedAlerts = paginateArray(sortedAlerts, page, pageSize);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#181B2C]">
            {t.reportsTab.title}
          </h2>
          <p className="text-sm text-[#68708A]">{t.reportsTab.desc}</p>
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
          className="rounded-lg border border-[#F8C9C9] bg-[#FEEEEE] px-4 py-3 text-sm text-[#B91C1C]"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5 hover:border-[#BAC1D6]">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#68708A]">
              {t.reportsTab.valuation}
            </span>
            <div className="flex justify-end">
              {loading ? (
                <Skeleton height={30} width={150} borderRadius={6} />
              ) : (
                <b className="text-right font-mono text-[26px] font-bold leading-tight tracking-[-0.03em] tabular-nums text-[#181B2C]">
                  {formatCurrency(Number(summary?.inventory_value || 0))}
                </b>
              )}
            </div>
            <small className="text-xs text-[#68708A]">{t.reportsTab.valuationSub}</small>
          </div>
        </Card>

        <Card className="p-5 hover:border-[#BAC1D6]">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#68708A]">
              {t.overview.lowStockAlert}
            </span>
            <div className="flex justify-end">
              {loading ? (
                <Skeleton height={30} width={64} borderRadius={6} />
              ) : (
                <b
                  className={
                    'text-right font-mono text-[26px] font-bold leading-tight tracking-[-0.03em] tabular-nums ' +
                    (lowStockCount > 0 ? 'text-[#9A5508]' : 'text-[#181B2C]')
                  }
                >
                  {formatNumber(lowStockCount)}
                </b>
              )}
            </div>
            <small className="text-xs text-[#68708A]">{t.overview.lowStockAlertSub}</small>
          </div>
        </Card>

        <Card className="p-5 hover:border-[#BAC1D6]">
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#68708A]">
              {t.overview.outOfStock}
            </span>
            <div className="flex justify-end">
              {loading ? (
                <Skeleton height={30} width={64} borderRadius={6} />
              ) : (
                <b
                  className={
                    'text-right font-mono text-[26px] font-bold leading-tight tracking-[-0.03em] tabular-nums ' +
                    (outOfStockCount > 0 ? 'text-[#B91C1C]' : 'text-[#181B2C]')
                  }
                >
                  {formatNumber(outOfStockCount)}
                </b>
              )}
            </div>
            <small className="text-xs text-[#68708A]">{t.overview.outOfStockSub}</small>
          </div>
        </Card>
      </div>

      <MovementChart title={t.reportsTab.chartTitle} />

      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 border-b border-[#D9DDE9] sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>{t.reportsTab.alertsTitle}</CardTitle>
            <CardDescription>{t.reportsTab.alertsSub}</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={alertSort}
              onChange={(e) => {
                setAlertSort(e.target.value as 'priority' | 'latest' | 'oldest');
                setPage(1);
              }}
              aria-label={t.common.sortByTime}
              className="h-8 rounded-md border border-[#D9DDE9] bg-white px-2.5 text-xs text-[#181B2C] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:border-[#6358D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
            >
              <option value="priority">{t.reportsTab.sortPriority}</option>
              <option value="latest">{t.common.sortLatest}</option>
              <option value="oldest">{t.common.sortOldest}</option>
            </select>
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
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4">
              <TableSkeleton rows={4} cols={7} hasAvatar={false} />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#ECEEF5] hover:bg-[#ECEEF5]">
                  <TableHead>{t.common.sku}</TableHead>
                  <TableHead>{t.common.productName}</TableHead>
                  <TableHead className="text-right">{t.common.stock}</TableHead>
                  <TableHead className="text-right">{t.common.threshold}</TableHead>
                  <TableHead className="text-right">{t.reportsTab.shortage}</TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => {
                        setAlertSort((prev) => (prev === 'latest' ? 'oldest' : 'latest'));
                        setPage(1);
                      }}
                      aria-label={interpolate(t.pagination.sortBy, { column: t.common.updatedAt })}
                      className={`inline-flex cursor-pointer items-center gap-1 text-left transition-colors duration-150 hover:text-[#181B2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4] ${
                        alertSort !== 'priority' ? 'text-[#4C3FB8]' : ''
                      }`}
                    >
                      <span>{t.common.updatedAt}</span>
                      {alertSort === 'latest' ? (
                        <ArrowDownIcon size={13} />
                      ) : alertSort === 'oldest' ? (
                        <ArrowUpIcon size={13} />
                      ) : (
                        <ArrowUpDownIcon size={13} className="opacity-50" />
                      )}
                    </button>
                  </TableHead>
                  <TableHead>{t.common.status}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedAlerts.items.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-[#474D66]">
                      {p.sku}
                    </TableCell>
                    <TableCell className="font-medium text-[#181B2C]">
                      {locale === 'vi' ? p.name : p.name_en?.trim() || p.name}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-[#181B2C]">
                      {formatNumber(p.stock_quantity)}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-[#68708A]">
                      {formatNumber(p.minimum_stock)}
                    </TableCell>
                    <TableCell
                      className={
                        'text-right font-mono font-semibold tabular-nums ' +
                        (p.status === 'OUT' ? 'text-[#B91C1C]' : 'text-[#9A5508]')
                      }
                    >
                      {formatNumber(p.shortage)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-[#68708A]">
                      {p.updated_at ? formatDate(p.updated_at) : '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant={p.status === 'OUT' ? 'destructive' : 'warning'}>
                        {p.status === 'OUT' ? t.common.outOfStock : t.common.lowStock}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {!sortedAlerts.length && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={7} className="py-10 text-center text-sm text-[#68708A]">
                      {t.reportsTab.emptyAlerts}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
          {!loading && (
            <Pagination
              page={paginatedAlerts.page}
              pageSize={pageSize}
              total={paginatedAlerts.total}
              itemLabel={t.common.products}
              onPageChange={setPage}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
