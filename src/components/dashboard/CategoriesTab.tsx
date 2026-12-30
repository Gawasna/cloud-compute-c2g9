'use client';

import React, { useMemo, useState } from 'react';
import { apiRequest } from '@/lib/api/cloudstock';
import { paginateArray } from '@/lib/utils/pagination';
import type { SortDirection } from '@/lib/utils/sql';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Modal,
  Pagination,
  ProductImage,
  StockBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import {
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowLeftRightIcon,
  ArrowUpIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  renderCategoryIcon,
} from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';
import type { Role } from '@/components/layout/Sidebar';
import ProductDetailModal from './ProductDetailModal';
import type { ApiCategory, Product } from './types';

export interface CategoriesTabProps {
  categories: ApiCategory[];
  products: Product[];
  role?: Role;
  onCategoriesChanged?: () => Promise<void> | void;
  onEditProduct?: (product: Product) => void;
  onCreateStockTicket?: (sku: string) => void;
  onNotify?: (message: string) => void;
}

interface CategorySummary {
  item: ApiCategory;
  primaryName: string;
  secondaryName: string | undefined;
  items: Product[];
  skuCount: number;
  totalUnits: number;
  valuation: number;
  alertCount: number;
  outCount: number;
  valueSharePct: number;
}

export default function CategoriesTab({
  categories,
  products,
  role = 'viewer',
  onCategoriesChanged,
  onEditProduct,
  onCreateStockTicket,
  onNotify,
}: CategoriesTabProps) {
  const { t, locale, formatNumber, formatCurrency, formatDate, interpolate } = useI18n();

  const [search, setSearch] = useState('');
  const [categorySort, setCategorySort] = useState<'latest' | 'oldest' | 'name'>('latest');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [itemSortDir, setItemSortDir] = useState<SortDirection>('desc');
  const [itemPage, setItemPage] = useState(1);
  const [itemPageSize, setItemPageSize] = useState(10);
  const [detailProductId, setDetailProductId] = useState<string | null>(null);

  // Admin Create/Edit Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ApiCategory | null>(null);
  const [formName, setFormName] = useState('');
  const [formNameEn, setFormNameEn] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Admin Delete Dialog State
  const [deleteTarget, setDeleteTarget] = useState<CategorySummary | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const enrichedCategories = useMemo<CategorySummary[]>(() => {
    const rawSummaries = categories.map((item) => {
      const primaryName =
        locale === 'vi'
          ? item.name
          : item.name_en?.trim() || item.name;
      const counterpart =
        locale === 'vi'
          ? item.name_en?.trim()
          : item.name;
      const secondaryName =
        counterpart && counterpart !== primaryName ? counterpart : undefined;

      const matched = products.filter(
        (p) =>
          p.categoryId === item.id ||
          p.category === primaryName ||
          p.category === item.name ||
          (item.name_en && p.category === item.name_en)
      );

      let totalUnits = 0;
      let valuation = 0;
      let alertCount = 0;
      let outCount = 0;

      for (const p of matched) {
        const stock = Number(p.stock) || 0;
        const price = Number(p.price) || 0;
        const min = Number(p.minimum) || 0;
        totalUnits += stock;
        valuation += stock * price;
        if (stock === 0) {
          outCount += 1;
          alertCount += 1;
        } else if (stock < min) {
          alertCount += 1;
        }
      }

      return {
        item,
        primaryName,
        secondaryName,
        items: matched,
        skuCount: matched.length,
        totalUnits,
        valuation,
        alertCount,
        outCount,
        valueSharePct: 0,
      };
    });

    const totalValuation = rawSummaries.reduce((sum, entry) => sum + entry.valuation, 0);
    return rawSummaries.map((entry) => ({
      ...entry,
      valueSharePct:
        totalValuation > 0 ? Math.round((entry.valuation / totalValuation) * 100) : 0,
    }));
  }, [categories, products, locale]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = !q
      ? [...enrichedCategories]
      : enrichedCategories.filter((entry) => {
          const haystack = `${entry.item.name} ${entry.item.name_en || ''}`.toLowerCase();
          return haystack.includes(q);
        });

    list.sort((a, b) => {
      if (categorySort === 'name') {
        return a.primaryName.localeCompare(b.primaryName, locale);
      }
      const timeA = Date.parse(a.item.updated_at || a.item.created_at || '') || 0;
      const timeB = Date.parse(b.item.updated_at || b.item.created_at || '') || 0;
      if (timeA !== timeB) {
        return categorySort === 'latest' ? timeB - timeA : timeA - timeB;
      }
      return a.primaryName.localeCompare(b.primaryName, locale);
    });

    return list;
  }, [enrichedCategories, search, categorySort, locale]);

  const activeCategory = useMemo(() => {
    if (filteredCategories.length === 0) return null;
    if (selectedCategoryId) {
      const match = filteredCategories.find((e) => e.item.id === selectedCategoryId);
      if (match) return match;
    }
    return filteredCategories[0];
  }, [filteredCategories, selectedCategoryId]);

  const sortedActiveItems = useMemo(() => {
    if (!activeCategory) return [];
    const items = [...activeCategory.items];
    items.sort((a, b) => {
      const timeA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
      const timeB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
      if (timeA !== timeB) {
        return itemSortDir === 'desc' ? timeB - timeA : timeA - timeB;
      }
      return a.name.localeCompare(b.name, locale);
    });
    return items;
  }, [activeCategory, itemSortDir, locale]);

  const detailProduct = useMemo(
    () => (detailProductId ? products.find((p) => p.id === detailProductId) ?? null : null),
    [products, detailProductId]
  );

  const openCreateModal = () => {
    setEditingCategory(null);
    setFormName('');
    setFormNameEn('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (item: ApiCategory) => {
    setEditingCategory(item);
    setFormName(item.name);
    setFormNameEn(item.name_en || '');
    setFormError('');
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (saving) return;
    setFormOpen(false);
    setFormError('');
  };

  const handleSaveCategory = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmedName = formName.trim();
    const trimmedNameEn = formNameEn.trim();
    if (!trimmedName) {
      setFormError(t.categoriesTab.errNameRequired);
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: trimmedName,
        nameEn: trimmedNameEn || null,
      };
      if (editingCategory) {
        await apiRequest<ApiCategory>(`/categories/${editingCategory.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        onNotify?.(t.categoriesTab.updatedSuccess);
      } else {
        const created = await apiRequest<ApiCategory>('/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (created?.id) {
          setSelectedCategoryId(created.id);
          setItemPage(1);
        }
        onNotify?.(t.categoriesTab.createdSuccess);
      }

      setFormOpen(false);
      await onCategoriesChanged?.();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.categoriesTab.saveError);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await apiRequest(`/categories/${deleteTarget.item.id}`, {
        method: 'DELETE',
      });
      if (selectedCategoryId === deleteTarget.item.id) {
        setSelectedCategoryId(null);
        setItemPage(1);
      }
      setDeleteTarget(null);
      onNotify?.(t.categoriesTab.deletedSuccess);
      await onCategoriesChanged?.();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : t.categoriesTab.deleteError);
    } finally {
      setDeleting(false);
    }
  };

  const isAdmin = role === 'admin';
  const showActionCol = role !== 'viewer';

  return (
    <div className="flex flex-col gap-3.5">
      {/* Master: Category Cards Grid */}
      <Card className="overflow-hidden border-[#D9DDE9] bg-white">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#D9DDE9] bg-[#ECEEF5] px-3.5 py-2.5">
          <div className="search-input-wrapper min-w-[200px] flex-1">
            <SearchIcon size={16} className="search-icon-adornment text-[#68708A]" />
            <Input
              placeholder={t.categoriesTab.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 border-[#D9DDE9] bg-white pl-9 text-sm text-[#181B2C] placeholder:text-[#68708A]"
            />
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <select
              value={categorySort}
              onChange={(e) => setCategorySort(e.target.value as 'latest' | 'oldest' | 'name')}
              aria-label={t.common.sortByTime}
              className="h-9 rounded-md border border-[#D9DDE9] bg-white px-3 text-sm text-[#181B2C] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:border-[#6358D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
            >
              <option value="latest">{t.common.sortLatest}</option>
              <option value="oldest">{t.common.sortOldest}</option>
              <option value="name">{t.categoriesTab.sortByName}</option>
            </select>
            <Badge
              variant="secondary"
              className="font-mono tabular-nums text-[11px] font-medium text-[#474D66]"
            >
              {interpolate(t.categoriesTab.categoriesCount, {
                count: formatNumber(filteredCategories.length),
              })}
            </Badge>
            {isAdmin && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={openCreateModal}
                className="h-9 shrink-0 px-3.5"
              >
                <PlusIcon size={15} />
                <span>{t.categoriesTab.addBtn}</span>
              </Button>
            )}
          </div>
        </div>

        <CardContent className="p-3.5">
          {filteredCategories.length === 0 ? (
            <EmptyState
              message={
                categories.length === 0
                  ? t.categoriesTab.emptyCategories
                  : t.categoriesTab.noCategoriesMatch
              }
              actionText={search ? t.productsTab.clearFilters : undefined}
              onAction={() => setSearch('')}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCategories.map((entry) => {
                const isSelected = activeCategory?.item.id === entry.item.id;
                const cannotDelete = entry.skuCount > 0;

                return (
                  <div
                    key={entry.item.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedCategoryId(entry.item.id);
                      setItemPage(1);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedCategoryId(entry.item.id);
                        setItemPage(1);
                      }
                    }}
                    className={`group flex cursor-pointer flex-col rounded-lg border p-3.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4] ${
                      isSelected
                        ? 'border-[#4C3FB8] bg-[#EEF0FC]/40 ring-1 ring-[#4C3FB8]/25'
                        : 'border-[#D9DDE9] bg-white hover:border-[#BAC1D6] hover:bg-[#F7F8FB]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`category-symbol flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                          isSelected
                            ? 'border-[#C7CCF4] bg-white text-[#4C3FB8]'
                            : 'border-[#C7CCF4] bg-[#EEF0FC] text-[#4C3FB8]'
                        }`}
                      >
                        {renderCategoryIcon(entry.primaryName, { size: 18 })}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-[#181B2C]">
                          {entry.primaryName}
                        </h3>
                        {entry.secondaryName && (
                          <p className="mt-0.5 truncate text-xs text-[#68708A]">
                            {entry.secondaryName}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <span className="rounded-md border border-[#D9DDE9] bg-[#ECEEF5] px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#474D66]">
                          {formatNumber(entry.skuCount)}
                        </span>
                        {isAdmin && (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`${t.common.edit} ${entry.primaryName}`}
                              title={t.common.edit}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(entry.item);
                              }}
                              className="h-7 w-7 text-[#68708A] hover:bg-white hover:text-[#4C3FB8]"
                            >
                              <EditIcon size={13} />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              disabled={cannotDelete}
                              aria-label={`${t.common.delete} ${entry.primaryName}`}
                              title={
                                cannotDelete
                                  ? t.categoriesTab.deleteBlockedHint
                                  : t.common.delete
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteError('');
                                setDeleteTarget(entry);
                              }}
                              className="h-7 w-7 text-[#68708A] hover:bg-[#FEEEEE] hover:text-[#B91C1C] disabled:opacity-40"
                            >
                              <Trash2Icon size={13} />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#D9DDE9]/75 pt-2.5">
                      <div>
                        <span className="block text-[10px] font-medium uppercase tracking-[0.04em] text-[#68708A]">
                          {t.categoriesTab.totalUnits}
                        </span>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold tabular-nums text-[#181B2C]">
                            {formatNumber(entry.totalUnits)}
                          </span>
                          {entry.alertCount > 0 ? (
                            <span
                              className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                                entry.outCount > 0 ? 'text-[#B91C1C]' : 'text-[#9A5508]'
                              }`}
                            >
                              <AlertTriangleIcon size={10} />
                              {interpolate(t.categoriesTab.alertsCount, {
                                count: formatNumber(entry.alertCount),
                              })}
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-[#0F6E4A]">
                              {t.categoriesTab.healthy}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="block text-[10px] font-medium uppercase tracking-[0.04em] text-[#68708A]">
                          {t.categoriesTab.valuation}
                        </span>
                        <span className="mt-0.5 block font-mono text-xs font-semibold tabular-nums text-[#181B2C]">
                          {formatCurrency(entry.valuation)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#ECEEF5]">
                        <div
                          className="h-full rounded-full bg-[#4C3FB8] transition-all duration-300"
                          style={{ width: `${Math.max(entry.valueSharePct, entry.skuCount > 0 ? 3 : 0)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] tabular-nums text-[#68708A]">
                        {entry.valueSharePct}%
                      </span>
                    </div>

                    {(entry.item.updated_at || entry.item.created_at) && (
                      <div className="mt-1.5 truncate font-mono text-[10px] tabular-nums text-[#68708A]">
                        {t.categoriesTab.updatedPrefix}:{' '}
                        {formatDate(entry.item.updated_at || entry.item.created_at || '')}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail: Products in Selected Category */}
      {activeCategory && (
        <Card className="overflow-hidden border-[#D9DDE9] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#D9DDE9] bg-[#ECEEF5] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex shrink-0 items-center text-[#4C3FB8]">
                {renderCategoryIcon(activeCategory.primaryName, { size: 16 })}
              </span>
              <h2 className="truncate text-sm font-semibold text-[#181B2C]">
                {interpolate(t.categoriesTab.itemsInCategory, {
                  name: activeCategory.primaryName,
                })}
              </h2>
              <Badge
                variant="secondary"
                className="font-mono tabular-nums text-[11px] font-medium text-[#474D66]"
              >
                {interpolate(t.categoriesTab.productsCount, {
                  count: formatNumber(activeCategory.skuCount),
                })}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums text-[#474D66]">
              <span>
                {t.categoriesTab.totalUnits}:{' '}
                <strong className="font-semibold text-[#181B2C]">
                  {formatNumber(activeCategory.totalUnits)}
                </strong>
              </span>
              <span className="text-[#BAC1D6]">|</span>
              <span>
                {t.categoriesTab.valuation}:{' '}
                <strong className="font-semibold text-[#181B2C]">
                  {formatCurrency(activeCategory.valuation)}
                </strong>
              </span>
              <select
                value={itemSortDir === 'desc' ? 'latest' : 'oldest'}
                onChange={(e) => {
                  setItemSortDir(e.target.value === 'oldest' ? 'asc' : 'desc');
                  setItemPage(1);
                }}
                aria-label={t.common.sortByTime}
                className="h-8 rounded-md border border-[#D9DDE9] bg-white px-2.5 font-sans text-xs text-[#181B2C] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:border-[#6358D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
              >
                <option value="latest">{t.common.sortLatest}</option>
                <option value="oldest">{t.common.sortOldest}</option>
              </select>
            </div>
          </div>

          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-[#ECEEF5]">
                  <TableHead>{t.common.productName}</TableHead>
                  <TableHead>{t.common.sku}</TableHead>
                  <TableHead className="text-right">{t.categoriesTab.unitCostPrice}</TableHead>
                  <TableHead className="text-right">
                    {t.common.stock} / {t.common.threshold}
                  </TableHead>
                  <TableHead>{t.common.status}</TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => {
                        setItemSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                        setItemPage(1);
                      }}
                      aria-label={interpolate(t.pagination.sortBy, { column: t.common.updatedAt })}
                      className="inline-flex cursor-pointer items-center gap-1 text-left text-[#4C3FB8] transition-colors duration-150 hover:text-[#181B2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
                    >
                      <span>{t.common.updatedAt}</span>
                      {itemSortDir === 'desc' ? <ArrowDownIcon size={13} /> : <ArrowUpIcon size={13} />}
                    </button>
                  </TableHead>
                  {showActionCol && (
                    <TableHead className="text-right">{t.common.action}</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginateArray(sortedActiveItems, itemPage, itemPageSize).items.map((p) => (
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
                    <TableCell className="text-right font-mono tabular-nums text-[13px] text-[#474D66]">
                      {formatCurrency(p.price)}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-[13px]">
                      <strong className="font-semibold text-[#181B2C]">
                        {formatNumber(p.stock)}
                      </strong>{' '}
                      <span className="text-[#68708A]">/ {formatNumber(p.minimum)}</span>{' '}
                      <span className="font-sans text-xs text-[#68708A]">
                        {p.unit.toLowerCase()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <StockBadge stock={p.stock} minimum={p.minimum} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-[#68708A]">
                      {p.updatedAt ? formatDate(p.updatedAt) : '—'}
                    </TableCell>
                    {showActionCol && (
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {role === 'admin' && onEditProduct && (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              title={t.common.edit}
                              aria-label={t.common.edit}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditProduct(p);
                              }}
                            >
                              <EditIcon size={14} />
                            </Button>
                          )}
                          {onCreateStockTicket && (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              title={t.productsTab.createTicket}
                              aria-label={t.productsTab.createTicket}
                              className="border-[#D9DDE9] bg-white text-[#4C3FB8] hover:border-[#C7CCF4] hover:bg-[#EEF0FC] hover:text-[#3B3096]"
                              onClick={(e) => {
                                e.stopPropagation();
                                onCreateStockTicket(p.sku);
                              }}
                            >
                              <ArrowLeftRightIcon size={14} />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
                {sortedActiveItems.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={showActionCol ? 7 : 6} className="py-8">
                      <EmptyState message={t.categoriesTab.noProductsInCategory} />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <Pagination
              page={paginateArray(sortedActiveItems, itemPage, itemPageSize).page}
              pageSize={itemPageSize}
              total={sortedActiveItems.length}
              itemLabel={t.common.products}
              onPageChange={setItemPage}
              onPageSizeChange={(nextSize) => {
                setItemPageSize(nextSize);
                setItemPage(1);
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        isOpen={Boolean(detailProduct)}
        onClose={() => setDetailProductId(null)}
        product={detailProduct}
        role={role}
        onEdit={onEditProduct}
        onCreateStockTicket={onCreateStockTicket}
      />

      {/* Admin Create / Edit Category Modal */}
      <Modal
        isOpen={formOpen}
        onClose={closeFormModal}
        title={editingCategory ? t.categoriesTab.editTitle : t.categoriesTab.addTitle}
        className="max-w-md"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={closeFormModal}
              disabled={saving}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={saving}
              onClick={() => void handleSaveCategory()}
            >
              {saving ? t.common.saving : t.common.save}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveCategory} className="flex flex-col gap-4">
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-[#F8C9C9] bg-[#FEEEEE] px-3 py-2 text-xs text-[#B91C1C]"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="category-name-input"
              className="text-xs font-medium text-[#474D66]"
            >
              {t.categoriesTab.nameLabel}
            </label>
            <Input
              id="category-name-input"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder={t.categoriesTab.namePlaceholder}
              maxLength={100}
              disabled={saving}
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="category-name-en-input"
              className="text-xs font-medium text-[#474D66]"
            >
              {t.categoriesTab.nameEnLabel}
            </label>
            <Input
              id="category-name-en-input"
              value={formNameEn}
              onChange={(e) => setFormNameEn(e.target.value)}
              placeholder={t.categoriesTab.nameEnPlaceholder}
              maxLength={100}
              disabled={saving}
            />
          </div>
        </form>
      </Modal>

      {/* Admin Delete Category Confirm Dialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setDeleteTarget(null);
            setDeleteError('');
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.categoriesTab.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? interpolate(t.categoriesTab.deleteConfirm, {
                    name: deleteTarget.primaryName,
                  })
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && (
            <div
              role="alert"
              className="rounded-md border border-[#F8C9C9] bg-[#FEEEEE] px-3 py-2 text-xs text-[#B91C1C]"
            >
              {deleteError}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>
              {t.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmDelete();
              }}
              className="border border-[#F8C9C9] bg-[#FEEEEE] text-[#B91C1C] hover:bg-[#F8C9C9]"
            >
              {deleting ? t.common.loading : t.common.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
