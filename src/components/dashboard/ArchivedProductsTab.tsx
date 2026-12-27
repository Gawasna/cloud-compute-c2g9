'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest, type ArchivedProduct, type ArchivedResponse } from '@/lib/api/cloudstock';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  ProductImage,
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
  CheckCircle2Icon,
  RotateCcwIcon,
  SearchIcon,
} from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';

export interface ArchivedProductsTabProps {
  onRestored?: () => Promise<void> | void;
}

export default function ArchivedProductsTab({ onRestored }: ArchivedProductsTabProps) {
  const { t, locale, formatNumber, formatDate, interpolate } = useI18n();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ArchivedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [reloadTrigger, setReloadTrigger] = useState(0);
  const [restoreTarget, setRestoreTarget] = useState<ArchivedProduct | null>(null);

  useEffect(() => {
    let active = true;

    apiRequest<ArchivedResponse>(
      `/products/archived?page=${page}&limit=20&search=${encodeURIComponent(query)}`
    )
      .then((response) => {
        if (!active) return;
        if (response.items.length === 0 && page > 1 && response.total > 0) {
          setPage((p) => p - 1);
        } else {
          setData(response);
        }
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : 'Unable to load archived products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, query, reloadTrigger]);

  const confirmRestore = async () => {
    const p = restoreTarget;
    if (!p || busyId) return;

    setRestoreTarget(null);
    setBusyId(p.id);
    setError('');
    setMessage('');
    try {
      await apiRequest(`/products/${encodeURIComponent(p.id)}/restore`, { method: 'PATCH' });
      setLoading(true);
      setReloadTrigger((v) => v + 1);
      if (onRestored) {
        await onRestored();
      }
      setMessage(interpolate(t.archivedTab.restoreSuccess, { sku: p.sku }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to restore product.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    setError('');
    setReloadTrigger((v) => v + 1);
  };

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 20));
  const targetDisplayName = restoreTarget
    ? locale === 'vi'
      ? restoreTarget.name
      : restoreTarget.name_en?.trim() || restoreTarget.name
    : '';

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 border-b border-[#E6EBF2] pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <CardTitle>{t.archivedTab.title}</CardTitle>
          <CardDescription className="mt-1">{t.archivedTab.desc}</CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading}
          className="shrink-0"
        >
          <RotateCcwIcon size={14} />
          {t.common.refresh}
        </Button>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        <form
          className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
          onSubmit={(e) => {
            e.preventDefault();
            setLoading(true);
            setPage(1);
            setQuery(search.trim());
          }}
        >
          <div className="search-input-wrapper relative min-w-0 flex-1">
            <SearchIcon
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
            />
            <Input
              aria-label={t.archivedTab.searchPlaceholder}
              placeholder={t.archivedTab.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="default" type="submit">
              {t.common.search}
            </Button>
            <span className="inline-flex h-9 items-center whitespace-nowrap rounded-md border border-[#E6EBF2] bg-[#F8FAFC] px-3 font-mono text-xs font-medium tabular-nums text-[#475569]">
              {interpolate(t.archivedTab.archivedCount, {
                count: formatNumber(data?.total ?? 0),
              })}
            </span>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-[#FEE2E2] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#DC2626]"
          >
            <AlertTriangleIcon size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-md border border-[#D1FAE5] bg-[#ECFDF5] px-3.5 py-2.5 text-sm text-[#047857]"
          >
            <CheckCircle2Icon size={16} className="mt-0.5 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {loading && !data ? (
          <TableSkeleton rows={5} cols={6} hasAvatar />
        ) : (
          <div className="overflow-hidden rounded-lg border border-[#E6EBF2]">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-[#F8FAFC]">
                  <TableHead>{t.common.productName}</TableHead>
                  <TableHead>{t.common.sku}</TableHead>
                  <TableHead>{t.common.category}</TableHead>
                  <TableHead className="text-right">{t.common.stock}</TableHead>
                  <TableHead>{t.archivedTab.archivedAt}</TableHead>
                  <TableHead className="text-right">{t.common.action}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="p-0">
                      <TableSkeleton rows={4} cols={6} hasAvatar />
                    </TableCell>
                  </TableRow>
                ) : data?.items.length ? (
                  data.items.map((p) => {
                    const primaryName =
                      locale === 'vi' ? p.name : p.name_en?.trim() || p.name;
                    const secondaryName =
                      locale === 'vi' ? p.name_en?.trim() : p.name;
                    const catName =
                      locale === 'vi'
                        ? p.category_name
                        : p.category_name_en?.trim() || p.category_name;
                    const unitSymbol =
                      locale === 'vi'
                        ? p.unit_symbol
                        : p.unit_symbol_en?.trim() || p.unit_symbol;

                    return (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <ProductImage
                              src={p.image_url}
                              alt={primaryName}
                              category={catName}
                              size="md"
                            />
                            <div className="min-w-0">
                              <strong className="block truncate text-[13px] font-semibold text-[#1E293B]">
                                {primaryName}
                              </strong>
                              {secondaryName &&
                                secondaryName.trim() !== primaryName.trim() && (
                                  <span className="block truncate text-xs text-[#64748B]">
                                    {secondaryName}
                                  </span>
                                )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-[#475569]">
                          {p.sku}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-[13px] text-[#475569]">
                          {catName}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right font-mono text-[13px] font-medium tabular-nums text-[#1E293B]">
                          {formatNumber(Number(p.stock_quantity))}{' '}
                          <span className="font-sans text-xs font-normal text-[#64748B]">
                            {unitSymbol.toLowerCase()}
                          </span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-[#64748B]">
                          {formatDate(p.deleted_at)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={busyId !== null}
                            onClick={() => setRestoreTarget(p)}
                          >
                            <RotateCcwIcon size={13} />
                            {busyId === p.id ? t.common.restoring : t.common.restore}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="p-0">
                      <EmptyState message={t.archivedTab.empty} />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E6EBF2] pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || page <= 1}
            onClick={() => {
              setLoading(true);
              setPage((p) => Math.max(1, p - 1));
            }}
          >
            {t.common.previous}
          </Button>
          <span className="px-2 font-mono text-xs tabular-nums text-[#475569]">
            {interpolate(t.common.pageOf, {
              page: formatNumber(page),
              total: formatNumber(totalPages),
            })}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || page >= totalPages}
            onClick={() => {
              setLoading(true);
              setPage((p) => p + 1);
            }}
          >
            {t.common.next}
          </Button>
        </div>
      </CardContent>

      <AlertDialog
        open={restoreTarget !== null}
        onOpenChange={(open) => {
          if (!open && busyId === null) {
            setRestoreTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.common.restore}</AlertDialogTitle>
            <AlertDialogDescription>
              {restoreTarget
                ? interpolate(t.archivedTab.restoreConfirm, {
                    name: targetDisplayName,
                    sku: restoreTarget.sku,
                  })
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busyId !== null}>
              {t.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={busyId !== null}
              onClick={() => void confirmRestore()}
            >
              {busyId !== null ? t.common.restoring : t.common.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
