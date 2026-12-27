'use client';

import React, { useState, useMemo } from 'react';
import type { Role } from '@/components/layout/Sidebar';
import {
  StockBadge,
  EmptyState,
  ProductImage,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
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
} from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';
import type { Product } from './types';
import ProductDetailModal from './ProductDetailModal';

export interface ProductsTabProps {
  role: Role;
  products: Product[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onCreateStockTicket: (sku: string) => void;
}

export default function ProductsTab({
  role,
  products,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onCreateStockTicket,
}: ProductsTabProps) {
  const { t, formatNumber, interpolate } = useI18n();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch = (
        (p.name || '') + ' ' +
        (p.nameOriginal || '') + ' ' +
        (p.nameEn || '') + ' ' +
        (p.sku || '') + ' ' +
        (p.category || '')
      )
        .toLowerCase()
        .includes(search.toLowerCase());

      const isOut = p.stock === 0;
      const isLow = p.stock > 0 && p.stock < p.minimum;
      const isIn = p.stock >= p.minimum;

      const matchFilter =
        filter === 'all' ||
        (filter === 'in_stock' && isIn) ||
        (filter === 'low_stock' && isLow) ||
        (filter === 'out_of_stock' && isOut);

      return matchSearch && matchFilter;
    });
  }, [products, search, filter]);

  return (
    <Card className="overflow-hidden border-[#E6EBF2] bg-white">
      <CardHeader className="flex flex-col gap-3 border-b border-[#E6EBF2] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold text-[#1E293B]">
            {t.productsTab.title}
          </CardTitle>
          <CardDescription className="mt-0.5 text-[13px] text-[#64748B]">
            {t.productsTab.desc}
          </CardDescription>
        </div>
        {role === 'admin' && (
          <Button
            type="button"
            variant="primary"
            size="default"
            onClick={onAddProduct}
            className="shrink-0"
          >
            <PlusIcon size={16} />
            <span>{t.productsTab.addBtn}</span>
          </Button>
        )}
      </CardHeader>

      <CardContent className="p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#E6EBF2] bg-[#F8FAFC] px-5 py-3">
          <div className="search-input-wrapper min-w-[220px] flex-1">
            <SearchIcon size={16} className="search-icon-adornment text-[#64748B]" />
            <Input
              placeholder={t.productsTab.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 border-[#E6EBF2] bg-white pl-9 text-sm text-[#1E293B] placeholder:text-[#64748B]"
            />
          </div>
          <select
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value as 'all' | 'in_stock' | 'low_stock' | 'out_of_stock')
            }
            aria-label={t.common.status}
            className="h-9 rounded-md border border-[#E6EBF2] bg-white px-3 text-sm text-[#1E293B] transition-colors duration-150 hover:border-[#CBD5E1] focus-visible:border-[#60A5FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
          >
            <option value="all">{t.common.all}</option>
            <option value="in_stock">{t.common.inStock}</option>
            <option value="low_stock">{t.common.lowStock}</option>
            <option value="out_of_stock">{t.common.outOfStock}</option>
          </select>
          <Badge variant="secondary" className="ml-auto font-mono tabular-nums text-[11px] font-medium text-[#475569]">
            {interpolate(t.productsTab.productCount, { count: formatNumber(visibleProducts.length) })}
          </Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-[#F8FAFC]">
              <TableHead>{t.common.productName}</TableHead>
              <TableHead>{t.common.sku}</TableHead>
              <TableHead>{t.common.category}</TableHead>
              <TableHead className="text-right">{t.common.stock}</TableHead>
              <TableHead className="text-right">{t.common.threshold}</TableHead>
              <TableHead>{t.common.status}</TableHead>
              {role !== 'viewer' && <TableHead className="text-right">{t.common.action}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleProducts.map((p) => (
              <TableRow
                key={p.id}
                onClick={() => setDetailProduct(p)}
                className="cursor-pointer transition-colors duration-150 hover:bg-[#F8FAFC]"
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
                      <strong className="block truncate text-[13px] font-semibold text-[#1E293B]">
                        {p.name}
                      </strong>
                      {p.secondaryName && (
                        <span className="block truncate text-xs text-[#64748B]">
                          {p.secondaryName}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono tabular-nums text-xs font-medium text-[#475569]">
                  {p.sku}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="font-normal text-[#475569]">
                    {p.category}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums text-[13px] font-semibold text-[#1E293B]">
                  {formatNumber(p.stock)}{' '}
                  <span className="font-sans text-xs font-normal text-[#64748B]">
                    {p.unit.toLowerCase()}
                  </span>
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums text-[13px] text-[#475569]">
                  {formatNumber(p.minimum)}
                </TableCell>
                <TableCell>
                  <StockBadge stock={p.stock} minimum={p.minimum} />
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
                            className="border-[#E6EBF2] bg-white text-[#475569] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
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
                            className="border-[#E6EBF2] bg-white text-[#DC2626] hover:border-[#FEE2E2] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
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
                          className="border-[#E6EBF2] bg-white text-[#2563EB] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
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
            {visibleProducts.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={role !== 'viewer' ? 7 : 6} className="py-10">
                  <EmptyState
                    message={t.productsTab.empty}
                    actionText={search || filter !== 'all' ? t.productsTab.clearFilters : undefined}
                    onAction={() => {
                      setSearch('');
                      setFilter('all');
                    }}
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <ProductDetailModal
        isOpen={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        product={detailProduct}
        role={role}
        onEdit={onEditProduct}
        onCreateStockTicket={onCreateStockTicket}
      />
    </Card>
  );
}
