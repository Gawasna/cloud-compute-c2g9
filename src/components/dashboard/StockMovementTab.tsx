'use client';

import React from 'react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ProductImage,
  StockBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { PlusIcon } from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';
import type { Product } from './types';

export interface StockMovementTabProps {
  products: Product[];
  onCreateTicket: () => void;
}

export default function StockMovementTab({
  products,
  onCreateTicket,
}: StockMovementTabProps) {
  const { t, formatNumber } = useI18n();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-[#64748B]">{t.stockTab.intro}</p>
        <Button type="button" onClick={onCreateTicket} className="shrink-0">
          <PlusIcon size={16} />
          <span>{t.stockTab.createBtn}</span>
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[#E6EBF2] pb-4">
          <CardTitle>{t.stockTab.panelTitle}</CardTitle>
          <CardDescription>{t.stockTab.panelDesc}</CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-[#F8FAFC]">
                <TableHead>{t.common.productName}</TableHead>
                <TableHead>{t.common.sku}</TableHead>
                <TableHead>{t.common.category}</TableHead>
                <TableHead className="text-right">{t.common.stock}</TableHead>
                <TableHead className="text-right">{t.common.threshold}</TableHead>
                <TableHead className="text-right">{t.common.status}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <ProductImage
                        src={p.imageUrl}
                        alt={p.name}
                        category={p.category}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[#1E293B]">
                          {p.name}
                        </div>
                        {p.secondaryName && (
                          <div className="truncate text-xs text-[#64748B]">
                            {p.secondaryName}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono tabular-nums text-xs font-medium text-[#475569] whitespace-nowrap">
                    {p.sku}
                  </TableCell>
                  <TableCell className="text-[#475569] whitespace-nowrap">
                    {p.category}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums font-medium text-[#1E293B] whitespace-nowrap">
                    {formatNumber(p.stock)}{' '}
                    <span className="font-sans text-xs font-normal text-[#64748B]">
                      {p.unit.toLowerCase()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                    {formatNumber(p.minimum)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <StockBadge stock={p.stock} minimum={p.minimum} />
                  </TableCell>
                </TableRow>
              ))}
              {products.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={6}
                    className="py-10 text-center text-sm text-[#64748B]"
                  >
                    {t.overview.noProducts}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
