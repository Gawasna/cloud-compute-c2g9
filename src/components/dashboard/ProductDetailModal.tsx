'use client';

import React, { useState, useEffect } from 'react';
import { Modal, StockBadge, ProductImage, Button } from '@/components/ui';
import {
  ArrowLeftRightIcon,
  EditIcon,
  renderCategoryIcon,
  EyeIcon,
  CloseIcon,
} from '@/components/ui/Icons';
import { useI18n } from '@/lib/i18n';
import type { Role } from '@/components/layout/Sidebar';
import type { Product } from './types';

export interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  role: Role;
  onEdit?: (product: Product) => void;
  onCreateStockTicket?: (sku: string) => void;
}

export default function ProductDetailModal({
  isOpen,
  onClose,
  product,
  role,
  onEdit,
  onCreateStockTicket,
}: ProductDetailModalProps) {
  const { t, formatCurrency, formatNumber, formatDate } = useI18n();
  const [showLightbox, setShowLightbox] = useState(false);

  // Close lightbox on Escape key press
  useEffect(() => {
    if (!showLightbox) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLightbox(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showLightbox]);

  if (!product) return null;

  const handleClose = () => {
    setShowLightbox(false);
    onClose();
  };

  const totalValue = Number(product.stock) * Number(product.price);
  const imageUrl = product.imageUrl?.trim() || null;
  const isLightboxVisible = isOpen && showLightbox && Boolean(imageUrl);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        closeOnEscape={!isLightboxVisible}
        title={t.productDetail.title}
        className="max-w-xl"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
            >
              {t.common.close}
            </Button>

            {role !== 'viewer' && onCreateStockTicket && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  onCreateStockTicket(product.sku);
                  handleClose();
                }}
              >
                <ArrowLeftRightIcon size={14} />
                <span>{t.productsTab.createTicket}</span>
              </Button>
            )}

            {role === 'admin' && onEdit && (
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  onEdit(product);
                  handleClose();
                }}
              >
                <EditIcon size={14} />
                <span>{t.common.edit}</span>
              </Button>
            )}
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {/* Top Summary Banner */}
          <div className="flex items-center gap-4 rounded-lg border border-[#D9DDE9] bg-[#F7F8FB] p-4">
            {imageUrl ? (
              <button
                type="button"
                onClick={() => setShowLightbox(true)}
                aria-label={t.productDetail.clickToEnlarge}
                title={t.productDetail.clickToEnlarge}
                className="group relative shrink-0 cursor-pointer overflow-hidden rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4]"
              >
                <ProductImage
                  src={imageUrl}
                  alt={product.name}
                  category={product.category}
                  size="xl"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-[#181B2C]/35 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <EyeIcon size={20} />
                </div>
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded bg-[#181B2C]/70 text-white transition-colors duration-150 group-hover:bg-[#4C3FB8]"
                >
                  <EyeIcon size={11} />
                </span>
              </button>
            ) : (
              <div className="shrink-0 overflow-hidden rounded-[6px]">
                <ProductImage
                  src={null}
                  alt={product.name}
                  category={product.category}
                  size="xl"
                />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#474D66]">
                  {product.sku}
                </span>
                <StockBadge stock={product.stock} minimum={product.minimum} />
              </div>
              <h3 className="truncate text-base font-semibold text-[#181B2C]">
                {product.name}
              </h3>
              {product.secondaryName && (
                <span className="mt-0.5 block truncate text-xs text-[#68708A]">
                  {product.secondaryName}
                </span>
              )}
            </div>
          </div>

          {/* 2-column Detail Specs Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#D9DDE9] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#68708A]">
                {t.common.category}
              </span>
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#181B2C]">
                <span className="text-[#474D66]">
                  {renderCategoryIcon(product.category, { size: 16 })}
                </span>
                <span>{product.category}</span>
              </div>
            </div>

            <div className="rounded-lg border border-[#D9DDE9] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#68708A]">
                {t.common.unit}
              </span>
              <span className="text-[13px] font-semibold text-[#181B2C]">
                {product.unit}
              </span>
            </div>

            <div className="rounded-lg border border-[#D9DDE9] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#68708A]">
                {t.productDetail.unitCostPrice}
              </span>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#181B2C]">
                {formatCurrency(product.price)}
              </span>
            </div>

            <div className="rounded-lg border border-[#D9DDE9] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#68708A]">
                {t.common.stock} / {t.common.threshold}
              </span>
              <span className="font-mono tabular-nums text-[13px] text-[#474D66]">
                <b className="font-semibold text-[#181B2C]">{formatNumber(product.stock)}</b> /{' '}
                {formatNumber(product.minimum)}{' '}
                <span className="font-sans text-xs text-[#68708A]">
                  {product.unit.toLowerCase()}
                </span>
              </span>
            </div>

            <div className="sm:col-span-2 flex items-center justify-between gap-4 rounded-lg border border-[#D9DDE9] bg-[#F7F8FB] px-4 py-3.5">
              <div>
                <span className="block text-[11px] font-medium uppercase tracking-[0.04em] text-[#68708A]">
                  {t.productDetail.totalValuation}
                </span>
                <span className="mt-0.5 block font-mono tabular-nums text-xs text-[#68708A]">
                  {formatNumber(product.stock)} {product.unit.toLowerCase()} × {formatCurrency(product.price)}
                </span>
              </div>
              <strong className="shrink-0 font-mono tabular-nums text-lg font-bold text-[#181B2C]">
                {formatCurrency(totalValue)}
              </strong>
            </div>

            <div className="rounded-lg border border-[#D9DDE9] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#68708A]">
                {t.common.createdAt}
              </span>
              <span className="font-mono tabular-nums text-xs font-medium text-[#474D66]">
                {product.createdAt ? formatDate(product.createdAt) : '—'}
              </span>
            </div>

            <div className="rounded-lg border border-[#D9DDE9] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#68708A]">
                {t.common.updatedAt}
              </span>
              <span className="font-mono tabular-nums text-xs font-medium text-[#474D66]">
                {product.updatedAt ? formatDate(product.updatedAt) : '—'}
              </span>
            </div>
          </div>
        </div>
      </Modal>

      {/* Lightbox / Fullscreen Image Preview */}
      {isLightboxVisible && imageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-[#181B2C]/45 p-6 backdrop-blur-md"
          onClick={() => setShowLightbox(false)}
        >
          {/* Top Action */}
          <div
            className="absolute right-6 top-5 z-[1001] flex items-center gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowLightbox(false)}
              aria-label={t.common.close}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#D9DDE9] bg-white/95 text-[#474D66] shadow-sm transition-colors duration-150 hover:border-[#BAC1D6] hover:bg-white hover:text-[#181B2C]"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          {/* Lightbox Image & Caption */}
          <div
            className="flex max-h-[85vh] max-w-[90vw] flex-col items-center justify-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-hidden rounded-lg border border-[#D9DDE9] bg-white p-2 shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={product.name}
                className="block max-h-[72vh] max-w-[85vw] rounded-md object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-md border border-[#D9DDE9] bg-white/95 px-4 py-2 text-[#181B2C] shadow-sm">
              <span className="font-mono tabular-nums text-xs font-semibold text-[#474D66]">
                {product.sku}
              </span>
              <span className="text-sm font-semibold text-[#181B2C]">{product.name}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
