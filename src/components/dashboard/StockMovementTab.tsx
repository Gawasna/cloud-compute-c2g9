'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  apiRequest,
  type ApiCategory,
  type ApiProduct,
  type ProductsResponse,
} from '@/lib/api/cloudstock';
import { DEFAULT_PAGE_SIZE } from '@/lib/utils/pagination';
import type { SortDirection, StockStatusFilter } from '@/lib/utils/sql';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Pagination,
  ProductImage,
  StockBadge,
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
  PlusIcon,
  SearchIcon,
} from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';
import { mapProductFromApi, type Product } from './types';

export interface StockMovementTabProps {
  categories: ApiCategory[];
  refreshVersion: number;
  onCreateTicket: (sku?: string, product?: Product) => void;
}

export default function StockMovementTab({
  categories,
  refreshVersion,
  onCreateTicket,
}: StockMovementTabProps) {
  const { t, locale, formatNumber, formatDate, interpolate } = useI18n();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>('all');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [rawItems, setRawItems] = useState<ApiProduct[]>([]);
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
    });
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (categoryFilter !== 'all') params.set('categoryId', categoryFilter);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    params.set('sortBy', 'updated_at');
    params.set('sortDir', sortDir);

    apiRequest<ProductsResponse>(`/products?${params.toString()}`)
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
        setError(err instanceof Error ? err.message : 'Unable to load stock levels.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, pageSize, debouncedSearch, categoryFilter, statusFilter, sortDir, refreshVersion]);

  const products = useMemo(
    () => rawItems.map((p) => mapProductFromApi(p, locale)),
    [rawItems, locale]
  );

  const hasActiveFilters =
    Boolean(search.trim()) || categoryFilter !== 'all' || statusFilter !== 'all';

  const clearFilters = () => {
    setLoading(true);
    setSearch('');
    setDebouncedSearch('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-[#68708A]">{t.stockTab.intro}</p>
        <Button type="button" onClick={() => onCreateTicket()} className="shrink-0">
          <PlusIcon size={16} />
          <span>{t.stockTab.createBtn}</span>
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[#D9DDE9] pb-4">
          <CardTitle>{t.stockTab.panelTitle}</CardTitle>
          <CardDescription>{t.stockTab.panelDesc}</CardDescription>
        </CardHeader>

        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#D9DDE9] bg-[#ECEEF5] px-3.5 py-2.5">
          <div className="search-input-wrapper min-w-[220px] flex-1">
            <SearchIcon size={16} className="search-icon-adornment text-[#68708A]" />
            <Input
              placeholder={t.stockTab.searchPlaceholder}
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
            value={categoryFilter}
            onChange={(e) => {
              setLoading(true);
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label={t.common.category}
            className="h-9 max-w-[200px] rounded-md border border-[#D9DDE9] bg-white px-3 text-sm text-[#181B2C] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:border-[#6358D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
          >
            <option value="all">{t.productsTab.allCategories}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {locale === 'vi' ? cat.name : cat.name_en?.trim() || cat.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setStatusFilter(e.target.value as StockStatusFilter);
              setPage(1);
            }}
            aria-label={t.common.status}
            className="h-9 rounded-md border border-[#D9DDE9] bg-white px-3 text-sm text-[#181B2C] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:border-[#6358D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
          >
            <option value="all">{t.common.all}</option>
            <option value="in_stock">{t.common.inStock}</option>
            <option value="low_stock">{t.common.lowStock}</option>
            <option value="out_of_stock">{t.common.outOfStock}</option>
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
            {interpolate(t.productsTab.productCount, { count: formatNumber(total) })}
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

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-[#ECEEF5]">
                <TableHead>{t.common.productName}</TableHead>
                <TableHead>{t.common.sku}</TableHead>
                <TableHead>{t.common.category}</TableHead>
                <TableHead className="text-right">{t.common.stock}</TableHead>
                <TableHead className="text-right">{t.common.threshold}</TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => {
                      setLoading(true);
                      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                      setPage(1);
                    }}
                    aria-label={interpolate(t.pagination.sortBy, { column: t.common.updatedAt })}
                    className="inline-flex cursor-pointer items-center gap-1 text-left text-[#4C3FB8] transition-colors duration-150 hover:text-[#181B2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
                  >
                    <span>{t.common.updatedAt}</span>
                    {sortDir === 'desc' ? <ArrowDownIcon size={13} /> : <ArrowUpIcon size={13} />}
                  </button>
                </TableHead>
                <TableHead className="text-right">{t.common.status}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && products.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7} className="p-0">
                    <TableSkeleton rows={6} cols={7} hasAvatar />
                  </TableCell>
                </TableRow>
              ) : (
                products.map((p) => (
                  <TableRow
                    key={p.id}
                    onClick={() => onCreateTicket(p.sku, p)}
                    className="cursor-pointer transition-colors duration-150 hover:bg-[#ECEEF5]"
                  >
                    <TableCell>
                      <div className="flex min-w-[200px] items-center gap-3">
                        <ProductImage
                          src={p.imageUrl}
                          alt={p.name}
                          category={p.category}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#181B2C]">
                            {p.name}
                          </div>
                          {p.secondaryName && (
                            <div className="truncate text-xs text-[#68708A]">
                              {p.secondaryName}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs font-medium tabular-nums text-[#474D66]">
                      {p.sku}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[#474D66]">
                      {p.category}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono font-medium tabular-nums text-[#181B2C]">
                      {formatNumber(p.stock)}{' '}
                      <span className="font-sans text-xs font-normal text-[#68708A]">
                        {p.unit.toLowerCase()}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono tabular-nums text-[#68708A]">
                      {formatNumber(p.minimum)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-[#68708A]">
                      {p.updatedAt ? formatDate(p.updatedAt) : '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <StockBadge stock={p.stock} minimum={p.minimum} />
                    </TableCell>
                  </TableRow>
                ))
              )}
              {!loading && products.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7} className="py-10">
                    <EmptyState
                      message={t.stockTab.empty}
                      actionText={hasActiveFilters ? t.stockTab.clearFilters : undefined}
                      onAction={hasActiveFilters ? clearFilters : undefined}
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
            itemLabel={t.common.products}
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
    </div>
  );
}
