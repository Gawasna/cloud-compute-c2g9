'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  Button,
  Input,
  Label,
  Modal,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils/cn';
import type { Product } from './types';

export interface StockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (stockData: {
    productId: string;
    type: 'IN' | 'OUT';
    quantity: number;
    note: string;
  }) => Promise<void>;
  products: Product[];
  initialSku?: string;
  initialProduct?: Product | null;
}

export default function StockModal({
  isOpen,
  onClose,
  onSave,
  products,
  initialSku = '',
  initialProduct = null,
}: StockModalProps) {
  const { t, locale, formatNumber, interpolate } = useI18n();
  const selectableProducts = useMemo(() => {
    if (!initialProduct) return products;
    if (products.some((p) => p.id === initialProduct.id)) return products;
    return [initialProduct, ...products];
  }, [products, initialProduct]);
  const [selectedSku, setSelectedSku] = useState(
    initialSku || initialProduct?.sku || selectableProducts[0]?.sku || ''
  );
  const [type, setType] = useState<'IN' | 'OUT'>('IN');
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedProduct = useMemo(
    () => selectableProducts.find((p) => p.sku === selectedSku),
    [selectableProducts, selectedSku]
  );

  const parsedQty = Number(quantity);
  const hasValidQty = Number.isSafeInteger(parsedQty) && parsedQty > 0;
  const projectedStock = selectedProduct
    ? hasValidQty
      ? type === 'IN'
        ? selectedProduct.stock + parsedQty
        : selectedProduct.stock - parsedQty
      : selectedProduct.stock
    : null;

  const previewTone: 'default' | 'warning' | 'danger' = !selectedProduct || projectedStock === null
    ? 'default'
    : projectedStock <= 0
      ? 'danger'
      : projectedStock < selectedProduct.minimum
        ? 'warning'
        : 'default';

  const previewStyles: Record<'default' | 'warning' | 'danger', string> = {
    default: 'border-[#C7CCF4] bg-[#EEF0FC] text-[#181B2C]',
    warning: 'border-[#F6DB9E] bg-[#FEF6E6] text-[#9A5508]',
    danger: 'border-[#F8C9C9] bg-[#FEEEEE] text-[#B91C1C]',
  };

  const previewValueStyles: Record<'default' | 'warning' | 'danger', string> = {
    default: 'text-[#4C3FB8]',
    warning: 'text-[#9A5508]',
    danger: 'text-[#B91C1C]',
  };

  const previewLabel = locale === 'vi' ? 'Dự kiến tồn kho sau phiếu' : 'Projected Stock Level';

  const handleConfirm = async () => {
    const product = selectableProducts.find((p) => p.sku === selectedSku);
    const qty = Number(quantity);

    if (!product) {
      setError(t.stockModal.errNotExists);
      return;
    }

    if (!Number.isSafeInteger(qty) || qty <= 0) {
      setError(t.stockModal.errPositive);
      return;
    }

    if (type === 'OUT' && qty > product.stock) {
      setError(
        interpolate(t.stockModal.errExceed, {
          stock: formatNumber(product.stock),
          unit: product.unit,
        })
      );
      return;
    }

    setError('');
    setSaving(true);

    try {
      await onSave({
        productId: product.id,
        type,
        quantity: qty,
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.stockModal.errCreate);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t.stockModal.title}
      description={t.stockModal.desc}
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={saving}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            disabled={saving}
            onClick={handleConfirm}
          >
            {saving ? t.common.saving : t.common.confirm}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="stock-modal-product">{t.stockModal.productLabel}</Label>
            <Select value={selectedSku} onValueChange={setSelectedSku}>
              <SelectTrigger id="stock-modal-product">
                <SelectValue placeholder={t.stockModal.productLabel} />
              </SelectTrigger>
              <SelectContent>
                {selectableProducts.map((p) => (
                  <SelectItem key={p.id} value={p.sku}>
                    {p.name} ({p.sku}) — {t.common.stock}: {formatNumber(p.stock)} {p.unit}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="stock-modal-type">{t.stockModal.typeLabel}</Label>
            <Select
              value={type}
              onValueChange={(value) => setType(value as 'IN' | 'OUT')}
            >
              <SelectTrigger id="stock-modal-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="IN">{t.stockModal.typeIn}</SelectItem>
                <SelectItem value="OUT">{t.stockModal.typeOut}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="stock-modal-quantity">{t.stockModal.quantityLabel}</Label>
            <Input
              id="stock-modal-quantity"
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="font-mono tabular-nums"
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="stock-modal-note">{t.stockModal.noteLabel}</Label>
            <Input
              id="stock-modal-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.stockModal.notePlaceholder}
            />
          </div>
        </div>

        {selectedProduct && projectedStock !== null && (
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-3 rounded-md border px-3.5 py-3 transition-colors duration-150',
              previewStyles[previewTone]
            )}
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold">{previewLabel}</div>
              <div className="mt-0.5 font-mono tabular-nums text-[11px] opacity-80">
                SKU {selectedProduct.sku} · {t.common.threshold}: {formatNumber(selectedProduct.minimum)}
              </div>
            </div>
            <div className="flex items-center gap-2 font-mono tabular-nums text-sm">
              <span className="font-medium text-[#474D66]">
                {formatNumber(selectedProduct.stock)}
              </span>
              <ArrowRight className="h-3.5 w-3.5 opacity-60 shrink-0" aria-hidden="true" />
              <span className={cn('font-semibold', previewValueStyles[previewTone])}>
                {formatNumber(projectedStock)}
              </span>
              <span className="font-sans text-xs font-normal opacity-80">
                {selectedProduct.unit}
              </span>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-md border border-[#F8C9C9] bg-[#FEEEEE] px-3 py-2 text-xs font-medium text-[#B91C1C]"
          >
            {error}
          </div>
        )}
      </div>
    </Modal>
  );
}
