'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  apiRequest,
  type ApiMovement,
  type MovementsResponse,
} from '@/lib/api/cloudstock';
import { DEFAULT_PAGE_SIZE } from '@/lib/utils/pagination';
import type { SortDirection } from '@/lib/utils/sql';
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  Input,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from '@/components/ui';
import {
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  SearchIcon,
} from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';
import { mapMovementFromApi } from './types';

export interface TransactionsTabProps {
  refreshVersion: number;
  roleDisplayNames: Record<string, string>;
  onCreateTicket?: () => void;
}

export default function TransactionsTab({
  refreshVersion,
  roleDisplayNames,
  onCreateTicket,
}: TransactionsTabProps) {
  const { t, formatNumber, formatDate, interpolate } = useI18n();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'IN' | 'OUT'>('all');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [rawItems, setRawItems] = useState<ApiMovement[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
      sortDir,
    });
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (typeFilter !== 'all') params.set('type', typeFilter);

    apiRequest<MovementsResponse>(`/movements?${params.toString()}`)
      .then((response) => {
        if (!active) return;
        if (response.items.length === 0 && page > 1 && response.total > 0) {
          setPage((prev) => Math.max(1, prev - 1));
          return;
        }
        setRawItems(response.items);
        setTotal(response.total);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load transactions.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, pageSize, debouncedSearch, typeFilter, sortDir, refreshVersion]);

  const transactions = useMemo(
    () => rawItems.map((m) => mapMovementFromApi(m, roleDisplayNames)),
    [rawItems, roleDisplayNames]
  );

  const hasActiveFilters = Boolean(search.trim()) || typeFilter !== 'all';

  const clearFilters = () => {
    setLoading(true);
    setSearch('');
    setDebouncedSearch('');
    setTypeFilter('all');
    setPage(1);
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#D9DDE9] bg-[#ECEEF5] px-3.5 py-2.5">
          <div className="search-input-wrapper min-w-[220px] flex-1">
            <SearchIcon size={16} className="search-icon-adornment text-[#68708A]" />
            <Input
              placeholder={t.transactionsTab.searchPlaceholder}
              value={search}
              onChange={(e) => {
                setLoading(true);
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-9 border-[#D9DDE9] bg-white pl-9 text-sm text-[#181B2C] placeholder:text-[#68708A]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setLoading(true);
              setTypeFilter(e.target.value as 'all' | 'IN' | 'OUT');
              setPage(1);
            }}
            aria-label={t.common.type}
            className="h-9 rounded-md border border-[#D9DDE9] bg-white px-3 text-sm text-[#181B2C] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:border-[#6358D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
          >
            <option value="all">{t.transactionsTab.allTypes}</option>
            <option value="IN">{t.common.inbound}</option>
            <option value="OUT">{t.common.outbound}</option>
          </select>

          <select
            value={sortDir === 'desc' ? 'latest' : 'oldest'}
            onChange={(e) => {
              setLoading(true);
              setSortDir(e.target.value === 'oldest' ? 'asc' : 'desc');
              setPage(1);
            }}
            aria-label={t.common.sortByTime}
            className="h-9 rounded-md border border-[#D9DDE9] bg-white px-3 text-sm text-[#181B2C] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:border-[#6358D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
          >
            <option value="latest">{t.common.sortLatest}</option>
            <option value="oldest">{t.common.sortOldest}</option>
          </select>

          <Badge
            variant="secondary"
            className="ml-auto font-mono tabular-nums text-[11px] font-medium text-[#474D66]"
          >
            {interpolate(t.transactionsTab.transactionCount, {
              count: formatNumber(total),
            })}
          </Badge>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-3.5 mt-3 flex items-start gap-2.5 rounded-md border border-[#F8C9C9] bg-[#FEEEEE] px-3.5 py-2.5 text-sm text-[#B91C1C]"
          >
            <AlertTriangleIcon size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-[#ECEEF5]">
              <TableHead>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                    setPage(1);
                  }}
                  aria-label={interpolate(t.pagination.sortBy, { column: t.common.timestamp })}
                  className="inline-flex cursor-pointer items-center gap-1 text-left text-[#4C3FB8] transition-colors duration-150 hover:text-[#181B2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
                >
                  <span>{t.common.timestamp}</span>
                  {sortDir === 'desc' ? <ArrowDownIcon size={13} /> : <ArrowUpIcon size={13} />}
                </button>
              </TableHead>
              <TableHead>{t.common.ticketId}</TableHead>
              <TableHead>{t.common.type}</TableHead>
              <TableHead>{t.common.sku}</TableHead>
              <TableHead className="text-right">{t.common.quantity}</TableHead>
              <TableHead>{t.common.performedBy}</TableHead>
              <TableHead>{t.common.note}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && transactions.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="p-0">
                  <TableSkeleton rows={6} cols={7} hasAvatar={false} />
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((tItem) => {
                const isInbound = tItem.type === 'IN';
                return (
                  <TableRow key={tItem.id}>
                    <TableCell className="whitespace-nowrap tabular-nums text-[#68708A]">
                      {formatDate(tItem.date)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs font-medium tabular-nums text-[#474D66]">
                      {tItem.id.slice(0, 8)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge
                        variant={isInbound ? 'success' : 'warning'}
                        className={
                          isInbound
                            ? 'border-[#B4E3CE] bg-[#E8F7F0] text-[#0F6E4A]'
                            : 'border-[#F6DB9E] bg-[#FEF6E6] text-[#9A5508]'
                        }
                      >
                        {isInbound ? t.common.inbound : t.common.outbound}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs font-medium tabular-nums text-[#181B2C]">
                      {tItem.sku}
                    </TableCell>
                    <TableCell
                      className={`whitespace-nowrap text-right font-mono font-medium tabular-nums ${
                        isInbound ? 'text-[#0F6E4A]' : 'text-[#9A5508]'
                      }`}
                    >
                      {isInbound ? '+' : '-'}
                      {formatNumber(tItem.quantity)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[#474D66]">
                      {tItem.actor}
                    </TableCell>
                    <TableCell className="max-w-[260px] truncate text-[#68708A]">
                      {tItem.note || '—'}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
            {!loading && transactions.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="p-0">
                  <EmptyState
                    message={
                      hasActiveFilters ? t.transactionsTab.noMatch : t.transactionsTab.empty
                    }
                    actionText={
                      hasActiveFilters
                        ? t.transactionsTab.clearFilters
                        : onCreateTicket
                          ? t.transactionsTab.createFirst
                          : undefined
                    }
                    onAction={hasActiveFilters ? clearFilters : onCreateTicket}
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          loading={loading}
          itemLabel={t.transactionsTab.unitLabel}
          onPageChange={(nextPage) => {
            setLoading(true);
            setPage(nextPage);
          }}
          onPageSizeChange={(nextSize) => {
            setLoading(true);
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </CardContent>
    </Card>
  );
}
