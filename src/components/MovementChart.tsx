'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiRequest, type ReportPeriod, type TrendResponse } from '@/lib/api/cloudstock';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartSkeleton,
  withErrorBoundary,
} from '@/components/ui';
import { MovementTrendChart } from '@/components/charts';
import { useI18n } from '@/lib/i18n';

const periodLabels: Record<ReportPeriod, { en: string; vi: string }> = {
  day: { en: 'Day', vi: 'Ngày' },
  week: { en: 'Week', vi: 'Tuần' },
  month: { en: 'Month', vi: 'Tháng' },
};

const periodRangeLabels: Record<ReportPeriod, { en: string; vi: string }> = {
  day: { en: 'Last 14 days', vi: '14 ngày gần nhất' },
  week: { en: 'Last 12 weeks', vi: '12 tuần gần nhất' },
  month: { en: 'Last 12 months', vi: '12 tháng gần nhất' },
};

const fmt = (iso: string, period: ReportPeriod) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (period === 'month') return `${String(m).padStart(2, '0')}/${y}`;
  if (period === 'week') return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
  return `${d}/${m}`;
};

function MovementChartInner({ title }: { title?: string }) {
  const { t, locale, formatNumber } = useI18n();
  const [period, setPeriod] = useState<ReportPeriod>('day');
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<TrendResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await apiRequest<TrendResponse>(`/reports/trend?period=${period}`);
        if (active) {
          setData(response);
          setError('');
        }
      } catch (e) {
        if (active) {
          setData(null);
          setError(
            e instanceof Error
              ? e.message
              : locale === 'vi'
                ? 'Không thể tải dữ liệu biểu đồ xu hướng.'
                : 'Unable to load trend chart data'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [period, reloadKey, locale]);

  const points = useMemo(
    () =>
      data?.points.map((p) => ({
        period: p.period,
        label: fmt(p.period, period),
        inbound: Number(p.inbound),
        outbound: Number(p.outbound),
      })) || [],
    [data, period]
  );

  const inboundTotal = useMemo(() => points.reduce((n, p) => n + p.inbound, 0), [points]);
  const outboundTotal = useMemo(() => points.reduce((n, p) => n + p.outbound, 0), [points]);

  const resolvedTitle = title || t.reportsTab.chartTitle;
  const metaText =
    locale === 'vi'
      ? `${periodRangeLabels[period].vi} · Múi giờ: UTC · Đơn vị: sản phẩm tồn kho`
      : `${periodRangeLabels[period].en} · Timezone: UTC · Units: inventory items`;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-col gap-3 border-b border-[#CDD9DC] sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{resolvedTitle}</CardTitle>
          <CardDescription className="text-xs">{metaText}</CardDescription>
        </div>
        <div
          className="inline-flex w-fit items-center rounded-md border border-[#CDD9DC] bg-[#E8EFF1] p-0.5"
          role="group"
          aria-label={locale === 'vi' ? 'Chọn chu kỳ báo cáo' : 'Select report period'}
        >
          {(['day', 'week', 'month'] as ReportPeriod[]).map((p) => {
            const active = period === p;
            return (
              <button
                type="button"
                key={p}
                aria-pressed={active}
                className={
                  'cursor-pointer rounded-[5px] border px-3 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#148590] ' +
                  (active
                    ? 'border-[#A9D2D6] bg-[#E3F1F2] text-[#0F6A73]'
                    : 'border-transparent text-[#5E747A] hover:text-[#13262A]')
                }
                onClick={() => {
                  if (period !== p) {
                    setLoading(true);
                    setPeriod(p);
                  }
                }}
              >
                {locale === 'vi' ? periodLabels[p].vi : periodLabels[p].en}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="p-5">
        <div className="mb-4 flex flex-wrap items-center gap-4 text-xs font-medium text-[#3B5258]">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0F6A73]" aria-hidden="true" />
            {t.common.inbound}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" aria-hidden="true" />
            {t.common.outbound}
          </span>
        </div>

        {error ? (
          <div
            className="flex flex-col gap-3 rounded-lg border border-[#F8C9C9] bg-[#FEEEEE] px-4 py-3 text-sm text-[#B91C1C] sm:flex-row sm:items-center sm:justify-between"
            role="alert"
          >
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit border-[#F8C9C9] bg-white text-[#B91C1C] hover:border-[#E5A3A3] hover:bg-[#FEEEEE]"
              onClick={() => {
                setData(null);
                setError('');
                setLoading(true);
                setReloadKey((k) => k + 1);
              }}
            >
              {locale === 'vi' ? 'Thử lại' : 'Retry'}
            </Button>
          </div>
        ) : loading ? (
          <ChartSkeleton height={240} type="bar" />
        ) : (
          <>
            <MovementTrendChart
              data={points}
              height={240}
              emptyText={
                locale === 'vi'
                  ? 'Chưa có giao dịch nhập/xuất nào được ghi nhận trong chu kỳ này.'
                  : 'No movement transactions recorded for this period.'
              }
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#CDD9DC] pt-3 text-xs text-[#5E747A]">
              <span>
                {locale === 'vi' ? 'Tổng trong kỳ:' : 'Period Total:'}{' '}
                {t.common.inbound}{' '}
                <b className="font-mono font-semibold tabular-nums text-[#13262A]">
                  {formatNumber(inboundTotal)}
                </b>
                {' · '}
                {t.common.outbound}{' '}
                <b className="font-mono font-semibold tabular-nums text-[#13262A]">
                  {formatNumber(outboundTotal)}
                </b>
              </span>
              <span>
                {locale === 'vi'
                  ? 'Khối lượng tồn kho vật lý, không phải Dòng tiền.'
                  : 'Physical inventory volume, not Cash Flow.'}
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default withErrorBoundary(MovementChartInner, { name: 'MovementChart' });
