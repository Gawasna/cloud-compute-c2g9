'use client';

import React, { useState, useEffect } from 'react';
import { Modal, StockBadge, ProductImage, Button, Badge } from '@/components/ui';
import {
  ArrowLeftRightIcon,
  EditIcon,
  renderCategoryIcon,
  EyeIcon,
  ExternalLinkIcon,
  CloseIcon,
  ImageIcon,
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

function getImageMeta(url: string | null | undefined) {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  let format = 'IMAGE';
  if (lower.includes('.webp') || lower.startsWith('data:image/webp')) {
    format = 'WEBP';
  } else if (lower.includes('.png') || lower.startsWith('data:image/png')) {
    format = 'PNG';
  } else if (lower.includes('.jpg') || lower.includes('.jpeg') || lower.startsWith('data:image/jpeg')) {
    format = 'JPEG';
  } else if (lower.includes('.svg') || lower.startsWith('data:image/svg')) {
    format = 'SVG';
  } else if (lower.includes('.avif') || lower.startsWith('data:image/avif')) {
    format = 'AVIF';
  } else if (lower.includes('.gif') || lower.startsWith('data:image/gif')) {
    format = 'GIF';
  }

  const isCdn = lower.startsWith('http://') || lower.startsWith('https://');

  return {
    url: trimmed,
    format,
    isCdn,
  };
}

export default function ProductDetailModal({
  isOpen,
  onClose,
  product,
  role,
  onEdit,
  onCreateStockTicket,
}: ProductDetailModalProps) {
  const { t, locale, formatCurrency, formatNumber } = useI18n();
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
  const imageMeta = getImageMeta(product.imageUrl);
  const isLightboxVisible = isOpen && showLightbox && !!imageMeta;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={product.name}
        description={product.secondaryName}
        className="max-w-xl"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
            >
              {t.common.cancel}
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
          <div className="flex items-center gap-4 rounded-lg border border-[#CDD9DC] bg-[#E8EFF1] p-4">
            <div
              className={`group relative shrink-0 overflow-hidden rounded-[6px] ${
                imageMeta ? 'cursor-pointer' : 'cursor-default'
              }`}
              onClick={() => {
                if (imageMeta) setShowLightbox(true);
              }}
              title={
                imageMeta
                  ? locale === 'vi'
                    ? 'Bấm để xem ảnh kích thước lớn'
                    : 'Click to view full image'
                  : undefined
              }
            >
              <ProductImage
                src={product.imageUrl}
                alt={product.name}
                category={product.category}
                size="xl"
              />
              {imageMeta && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#13262A]/35 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <EyeIcon size={22} />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#3B5258]">
                  {product.sku}
                </span>
                <StockBadge stock={product.stock} minimum={product.minimum} />
                {imageMeta && (
                  <>
                    <Badge
                      variant="default"
                      className="px-1.5 py-0 text-[10px] font-bold uppercase tracking-wide"
                    >
                      {imageMeta.format}
                    </Badge>
                    {imageMeta.isCdn && (
                      <Badge
                        variant="success"
                        className="px-1.5 py-0 text-[10px] font-bold uppercase tracking-wide"
                      >
                        CDN
                      </Badge>
                    )}
                  </>
                )}
              </div>
              <h3 className="truncate text-base font-semibold text-[#13262A]">
                {product.name}
              </h3>
              {product.secondaryName && (
                <span className="mt-0.5 block truncate text-xs text-[#5E747A]">
                  {product.secondaryName}
                </span>
              )}
            </div>
          </div>

          {/* Image URL & Action Box (if image exists) */}
          {imageMeta && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#CDD9DC] bg-white px-3.5 py-2.5">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="flex shrink-0 items-center text-[#0F6A73]">
                  <ImageIcon size={16} />
                </span>
                <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[#5E747A]">
                  URL:
                </span>
                <a
                  href={imageMeta.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate font-mono text-xs text-[#0F6A73] transition-colors duration-150 hover:text-[#0B5259] hover:underline"
                  title={imageMeta.url}
                >
                  {imageMeta.url}
                </a>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowLightbox(true)}
                  className="h-7 px-2.5 text-[11px]"
                >
                  <EyeIcon size={12} />
                  <span>{locale === 'vi' ? 'Xem ảnh' : 'View'}</span>
                </Button>
                <a
                  href={imageMeta.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#CDD9DC] bg-[#E8EFF1] text-[#3B5258] transition-colors duration-150 hover:border-[#A9D2D6] hover:bg-[#E3F1F2] hover:text-[#0F6A73]"
                  title={locale === 'vi' ? 'Mở trong tab mới' : 'Open in new tab'}
                  aria-label={locale === 'vi' ? 'Mở trong tab mới' : 'Open in new tab'}
                >
                  <ExternalLinkIcon size={12} />
                </a>
              </div>
            </div>
          )}

          {/* 2-column Detail Specs Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#CDD9DC] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#5E747A]">
                {t.common.category}
              </span>
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#13262A]">
                <span className="text-[#3B5258]">
                  {renderCategoryIcon(product.category, { size: 16 })}
                </span>
                <span>{product.category}</span>
              </div>
            </div>

            <div className="rounded-lg border border-[#CDD9DC] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#5E747A]">
                {t.common.unit}
              </span>
              <span className="text-[13px] font-semibold text-[#13262A]">
                {product.unit}
              </span>
            </div>

            <div className="rounded-lg border border-[#CDD9DC] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#5E747A]">
                {locale === 'vi' ? 'Giá vốn đơn vị' : 'Unit Cost Price'}
              </span>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#13262A]">
                {formatCurrency(product.price)}
              </span>
            </div>

            <div className="rounded-lg border border-[#CDD9DC] bg-white px-3.5 py-3">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#5E747A]">
                {t.common.stock} / {t.common.threshold}
              </span>
              <span className="font-mono tabular-nums text-[13px] text-[#3B5258]">
                <b className="font-semibold text-[#13262A]">{formatNumber(product.stock)}</b> /{' '}
                {formatNumber(product.minimum)}{' '}
                <span className="font-sans text-xs text-[#5E747A]">
                  {product.unit.toLowerCase()}
                </span>
              </span>
            </div>

            <div className="sm:col-span-2 flex items-center justify-between rounded-lg border border-[#CDD9DC] bg-[#E8EFF1] px-4 py-3.5">
              <span className="text-xs font-medium text-[#3B5258]">
                {locale === 'vi' ? 'Tổng giá trị hàng tồn' : 'Total Inventory Valuation'}
              </span>
              <strong className="font-mono tabular-nums text-base font-bold text-[#0F6A73]">
                {formatCurrency(totalValue)}
              </strong>
            </div>
          </div>
        </div>
      </Modal>

      {/* Lightbox / Fullscreen Image Preview */}
      {isLightboxVisible && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          className="fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-[#13262A]/45 p-6 backdrop-blur-md"
          onClick={() => setShowLightbox(false)}
        >
          {/* Top Actions */}
          <div
            className="absolute right-6 top-5 z-[1001] flex items-center gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <a
              href={imageMeta.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CDD9DC] bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#13262A] shadow-sm transition-colors duration-150 hover:border-[#A9D2D6] hover:bg-[#E3F1F2] hover:text-[#0F6A73]"
            >
              <ExternalLinkIcon size={14} />
              <span>{locale === 'vi' ? 'Mở tab mới' : 'Open in tab'}</span>
            </a>
            <button
              type="button"
              onClick={() => setShowLightbox(false)}
              aria-label={locale === 'vi' ? 'Đóng' : 'Close'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#CDD9DC] bg-white/95 text-[#3B5258] shadow-sm transition-colors duration-150 hover:border-[#A7BCC2] hover:bg-white hover:text-[#13262A]"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          {/* Lightbox Image & Caption */}
          <div
            className="flex max-h-[85vh] max-w-[90vw] flex-col items-center justify-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-hidden rounded-lg border border-[#CDD9DC] bg-white p-2 shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageMeta.url}
                alt={product.name}
                className="block max-h-[72vh] max-w-[85vw] rounded-md object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-md border border-[#CDD9DC] bg-white/95 px-4 py-2 text-[#13262A] shadow-sm">
              <span className="font-mono tabular-nums text-xs font-semibold text-[#3B5258]">
                {product.sku}
              </span>
              <span className="text-sm font-semibold text-[#13262A]">{product.name}</span>
              <Badge variant="default" className="px-1.5 py-0 text-[10px] font-bold uppercase">
                {imageMeta.format}
              </Badge>
              {imageMeta.isCdn && (
                <Badge variant="success" className="px-1.5 py-0 text-[10px] font-bold uppercase">
                  CDN
                </Badge>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
