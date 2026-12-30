'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { Role } from '@/components/layout/Sidebar';
import {
  apiRequest,
  type ApiCategory,
  type ApiProduct,
  type ProductsResponse,
} from '@/lib/api/cloudstock';
import { DEFAULT_PAGE_SIZE } from '@/lib/utils/pagination';
import type { ProductSortKey, SortDirection, StockStatusFilter } from '@/lib/utils/sql';
import {
  StockBadge,
  EmptyState,
  ProductImage,
  Pagination,
  TableSkeleton,
  Card,
  CardContent,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Input,
  Button,
  Badge,
} from '@/components/ui';
import {
  PlusIcon,
  SearchIcon,
  EditIcon,
  Trash2Icon,
  ArrowLeftRightIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  AlertTriangleIcon,
} from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';
import { mapProductFromApi, type Product } from './types';
import ProductDetailModal from './ProductDetailModal';

export interface ProductsTabProps {
  role: Role;
  categories: ApiCategory[];
  refreshVersion: number;
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onCreateStockTicket: (sku: string, product?: Product) => void;
}

export default function ProductsTab({
  role,
  categories,
  refreshVersion,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onCreateStockTicket,
}: ProductsTabProps) {
  const { t, locale, formatNumber, formatDate, interpolate } = useI18n();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<ProductSortKey>('updated_at');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [rawItems, setRawItems] = useState<ApiProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailProductId, setDetailProductId] = useState<string | null>(null);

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
    params.set('sortBy', sortBy);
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
        setError(err instanceof Error ? err.message : 'Unable to load products.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, pageSize, debouncedSearch, categoryFilter, statusFilter, sortBy, sortDir, refreshVersion]);

  const products = useMemo(
    () => rawItems.map((p) => mapProductFromApi(p, locale)),
    [rawItems, locale]
  );

  const detailProduct = useMemo(
    () => (detailProductId ? products.find((p) => p.id === detailProductId) ?? null : null),
    [products, detailProductId]
  );

  const hasActiveFilters =
    Boolean(search.trim()) || categoryFilter !== 'all' || statusFilter !== 'all';

  const handleSort = (column: ProductSortKey) => {
    setLoading(true);
    setPage(1);
    if (column === 'updated_at') {
      if (sortBy !== 'updated_at') {
        setSortBy('updated_at');
        setSortDir('desc');
      } else {
        setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
      }
      return;
    }
    if (sortBy !== column) {
      setSortBy(column);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortBy('updated_at');
      setSortDir('desc');
    }
  };

  const timeSortValue =
    sortBy === 'updated_at' ? (sortDir === 'desc' ? 'latest' : 'oldest') : 'custom';

  const renderSortHeader = (
    column: ProductSortKey,
    label: string,
    alignRight = false
  ) => {
    const isActive = sortBy === column;
    return (
      <TableHead className={alignRight ? 'text-right' : undefined}>
        <button
          type="button"
          onClick={() => handleSort(column)}
          aria-label={interpolate(t.pagination.sortBy, { column: label })}
          className={`inline-flex cursor-pointer items-center gap-1 text-left transition-colors duration-150 hover:text-[#181B2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4] ${
            alignRight ? 'ml-auto flex-row-reverse' : ''
          } ${isActive ? 'text-[#4C3FB8]' : ''}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDir === 'asc' ? (
              <ArrowUpIcon size={13} />
            ) : (
              <ArrowDownIcon size={13} />
            )
          ) : (
            <ArrowUpDownIcon size={13} className="opacity-50" />
          )}
        </button>
      </TableHead>
    );
  };

  const clearFilters = () => {
    setLoading(true);
    setSearch('');
    setDebouncedSearch('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  return (
    <Card className="overflow-hidden border-[#D9DDE9] bg-white">
      <CardContent className="p-0">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#D9DDE9] bg-[#ECEEF5] px-3.5 py-2.5">
          <div className="search-input-wrapper min-w-[220px] flex-1">
            <SearchIcon size={16} className="search-icon-adornment text-[#68708A]" />
            <Input
              placeholder={t.productsTab.searchPlaceholder}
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
            value={timeSortValue}
            onChange={(e) => {
              const value = e.target.value;
              if (value !== 'latest' && value !== 'oldest') return;
              setLoading(true);
              setSortBy('updated_at');
              setSortDir(value === 'latest' ? 'desc' : 'asc');
              setPage(1);
            }}
            aria-label={t.common.sortByTime}
            className="h-9 rounded-md border border-[#D9DDE9] bg-white px-3 text-sm text-[#181B2C] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:border-[#6358D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
          >
            <option value="latest">{t.common.sortLatest}</option>
            <option value="oldest">{t.common.sortOldest}</option>
            {timeSortValue === 'custom' && (
              <option value="custom" disabled>
                {t.common.sortCustom}
              </option>
            )}
          </select>

          <div className="ml-auto flex items-center gap-2.5">
            <Badge
              variant="secondary"
              className="font-mono tabular-nums text-[11px] font-medium text-[#474D66]"
            >
              {interpolate(t.productsTab.productCount, { count: formatNumber(total) })}
            </Badge>
            {role === 'admin' && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={onAddProduct}
                className="h-9 shrink-0 px-3.5"
              >
                <PlusIcon size={15} />
                <span>{t.productsTab.addBtn}</span>
              </Button>
            )}
          </div>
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
              {renderSortHeader('name', t.common.productName)}
              {renderSortHeader('sku', t.common.sku)}
              {renderSortHeader('category', t.common.category)}
              {renderSortHeader('stock', t.common.stock, true)}
              {renderSortHeader('minimum', t.common.threshold, true)}
              <TableHead>{t.common.status}</TableHead>
              {renderSortHeader('updated_at', t.common.updatedAt)}
              {role !== 'viewer' && <TableHead className="text-right">{t.common.action}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && products.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={role !== 'viewer' ? 8 : 7} className="p-0">
                  <TableSkeleton rows={6} cols={role !== 'viewer' ? 8 : 7} hasAvatar />
                </TableCell>
              </TableRow>
            ) : (
              products.map((p) => (
                <TableRow
                  key={p.id}
                  onClick={() => setDetailProductId(p.id)}
                  className="cursor-pointer transition-colors duration-150 hover:bg-[#ECEEF5]"
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <ProductImage
                        src={p.imageUrl}
                        alt={p.name}
                        category={p.category}
                        size="md"
                        className="item-avatar"
                      />
                      <div className="min-w-0">
                        <strong className="block truncate text-[13px] font-semibold text-[#181B2C]">
                          {p.name}
                        </strong>
                        {p.secondaryName && (
                          <span className="block truncate text-xs text-[#68708A]">
                            {p.secondaryName}
                          </span>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono tabular-nums text-xs font-medium text-[#474D66]">
                    {p.sku}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal text-[#474D66]">
                      {p.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums text-[13px] font-semibold text-[#181B2C]">
                    {formatNumber(p.stock)}{' '}
                    <span className="font-sans text-xs font-normal text-[#68708A]">
                      {p.unit.toLowerCase()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums text-[13px] text-[#474D66]">
                    {formatNumber(p.minimum)}
                  </TableCell>
                  <TableCell>
                    <StockBadge stock={p.stock} minimum={p.minimum} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-[#68708A]">
                    {p.updatedAt ? formatDate(p.updatedAt) : '—'}
                  </TableCell>
                  {role !== 'viewer' && (
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {role === 'admin' && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              title={t.common.edit}
                              aria-label={t.common.edit}
                              className="border-[#D9DDE9] bg-white text-[#474D66] hover:border-[#C7CCF4] hover:bg-[#EEF0FC] hover:text-[#4C3FB8]"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditProduct(p);
                              }}
                            >
                              <EditIcon size={14} />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              title={t.common.delete}
                              aria-label={t.common.delete}
                              className="border-[#D9DDE9] bg-white text-[#B91C1C] hover:border-[#F8C9C9] hover:bg-[#FEEEEE] hover:text-[#B91C1C]"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteProduct(p);
                              }}
                            >
                              <Trash2Icon size={14} />
                            </Button>
                          </>
                        )}
                        {role === 'staff' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            title={t.productsTab.createTicket}
                            aria-label={t.productsTab.createTicket}
                            className="border-[#D9DDE9] bg-white text-[#4C3FB8] hover:border-[#C7CCF4] hover:bg-[#EEF0FC] hover:text-[#3B3096]"
                            onClick={(e) => {
                              e.stopPropagation();
                              onCreateStockTicket(p.sku, p);
                            }}
                          >
                            <ArrowLeftRightIcon size={14} />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
            {!loading && products.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={role !== 'viewer' ? 8 : 7} className="py-10">
                  <EmptyState
                    message={t.productsTab.empty}
                    actionText={hasActiveFilters ? t.productsTab.clearFilters : undefined}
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

      <ProductDetailModal
        isOpen={Boolean(detailProduct)}
        onClose={() => setDetailProductId(null)}
        product={detailProduct}
        role={role}
        onEdit={onEditProduct}
        onCreateStockTicket={(sku) => onCreateStockTicket(sku, detailProduct ?? undefined)}
      />
    </Card>
  );
}
