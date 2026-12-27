'use client';

import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, RefreshCw, Trash2 } from 'lucide-react';
import { Modal, ProductImage, Button, Input, Badge } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { generateOpaqueSku, isValidSku } from '@/lib/utils/normalize';
import {
  processProductImage,
  uploadProductImage,
  formatFileSize,
  type ProcessedProductImage,
} from '@/lib/media';
import type { ApiCategory, ApiUnit, Product } from './types';

export interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (productData: {
    name: string;
    nameEn?: string;
    sku: string;
    categoryId: string;
    unitId: string;
    costPrice: number;
    minimumStock: number;
    initialStock: number;
    editId?: string;
    imageUrl?: string | null;
  }) => Promise<void>;
  categories: ApiCategory[];
  units: ApiUnit[];
  editProduct?: Product | null;
}

const SELECT_CLASS =
  'h-9 w-full rounded-md border border-[#CDD9DC] bg-white px-3 text-sm text-[#13262A] transition-colors duration-150 hover:border-[#A7BCC2] focus-visible:border-[#148590] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#148590]';

export default function ProductModal({
  isOpen,
  onClose,
  onSave,
  categories,
  units,
  editProduct,
}: ProductModalProps) {
  const { t, locale } = useI18n();

  const initialName = editProduct ? (editProduct.nameOriginal || editProduct.name) : '';
  const initialNameEn = editProduct ? (editProduct.nameEn || '') : '';
  const isInitiallySame = Boolean(initialName && initialNameEn && initialName === initialNameEn);

  const [name, setName] = useState(initialName);
  const [nameEn, setNameEn] = useState(initialNameEn);
  const [nameAlreadyEnglish, setNameAlreadyEnglish] = useState(isInitiallySame);
  const [sku, setSku] = useState(editProduct ? editProduct.sku : '');
  const [categoryId, setCategoryId] = useState(
    editProduct?.categoryId || categories[0]?.id || ''
  );
  const [unitId, setUnitId] = useState(
    editProduct?.unitId || units[0]?.id || ''
  );
  const [price, setPrice] = useState(
    editProduct ? String(editProduct.price) : '0'
  );
  const [stock, setStock] = useState(
    editProduct ? String(editProduct.stock) : '0'
  );
  const [minimum, setMinimum] = useState(
    editProduct ? String(editProduct.minimum) : '10'
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusText, setStatusText] = useState('');

  // Client-side image processing states
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(
    editProduct?.imageUrl || null
  );
  const [processedImage, setProcessedImage] = useState<ProcessedProductImage | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cleanup object URLs on unmount or when image changes
  useEffect(() => {
    return () => {
      if (processedImage?.previewUrl) {
        URL.revokeObjectURL(processedImage.previewUrl);
      }
    };
  }, [processedImage]);

  const toggleNameAlreadyEnglish = (checked: boolean) => {
    setNameAlreadyEnglish(checked);
    if (checked) {
      setNameEn(name);
    }
  };

  const handleProcessFile = async (file: File) => {
    setImageError(null);
    setIsProcessingImage(true);
    setExistingImageUrl(null);
    try {
      const result = await processProductImage(file, {
        maxDimension: 800,
        quality: 0.82,
      });
      if (processedImage?.previewUrl) {
        URL.revokeObjectURL(processedImage.previewUrl);
      }
      setProcessedImage(result);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Error processing image');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await handleProcessFile(files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await handleProcessFile(files[0]);
    }
    e.target.value = '';
  };

  const handleRemoveImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (processedImage?.previewUrl) {
      URL.revokeObjectURL(processedImage.previewUrl);
    }
    setProcessedImage(null);
    setExistingImageUrl(null);
    setImageError(null);
  };

  const handleChangeImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleModalClose = () => {
    if (saving) return;
    if (processedImage?.previewUrl) {
      URL.revokeObjectURL(processedImage.previewUrl);
    }
    setProcessedImage(null);
    setImageError(null);
    setStatusText('');
    onClose();
  };

  const handleConfirm = async () => {
    const trimmedName = name.trim();
    const trimmedNameEn = nameAlreadyEnglish ? trimmedName : (nameEn.trim() || undefined);
    const trimmedSku = sku.trim();
    const targetCategory = categories.find((c) => c.id === categoryId) || categories[0];
    const targetUnit = units.find((u) => u.id === unitId) || units[0];
    const numPrice = Number(price);
    const numMinimum = Number(minimum);
    const numStock = Number(stock);

    if (!trimmedName || !trimmedSku || !targetCategory || !targetUnit) {
      setError(t.productModal.errRequired);
      return;
    }

    if (!isValidSku(trimmedSku)) {
      setError(t.productModal.errSkuFormat);
      return;
    }

    if (
      !Number.isFinite(numPrice) ||
      numPrice < 0 ||
      !Number.isInteger(numMinimum) ||
      numMinimum < 0 ||
      !Number.isInteger(numStock) ||
      numStock < 0
    ) {
      setError(t.productModal.errNumbers);
      return;
    }

    if (!editProduct && numStock > 0) {
      setError(t.productModal.errInitialStock);
      return;
    }

    setError('');
    setSaving(true);

    try {
      let finalImageUrl: string | null = null;

      if (processedImage?.blob) {
        setStatusText(
          locale === 'vi'
            ? 'Đang tải ảnh lên Cloudflare R2...'
            : 'Uploading image to Cloudflare R2...'
        );

        const uploadRes = await uploadProductImage(processedImage.blob);
        if (!uploadRes.success || !uploadRes.url) {
          setError(
            uploadRes.error ||
              (locale === 'vi'
                ? 'Không thể tải ảnh lên Cloudflare R2.'
                : 'Failed to upload image to Cloudflare R2.')
          );
          setSaving(false);
          setStatusText('');
          return;
        }

        finalImageUrl = uploadRes.url;
      } else if (existingImageUrl) {
        finalImageUrl = existingImageUrl;
      } else {
        finalImageUrl = null;
      }

      setStatusText(
        locale === 'vi'
          ? 'Đang lưu thông tin sản phẩm...'
          : 'Saving product information...'
      );

      await onSave({
        name: trimmedName,
        nameEn: trimmedNameEn,
        sku: trimmedSku,
        categoryId: targetCategory.id,
        unitId: targetUnit.id,
        costPrice: numPrice,
        minimumStock: numMinimum,
        initialStock: numStock,
        editId: editProduct?.id,
        imageUrl: finalImageUrl,
      });

      if (processedImage?.previewUrl) {
        URL.revokeObjectURL(processedImage.previewUrl);
      }
      setProcessedImage(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.productModal.errSave);
    } finally {
      setSaving(false);
      setStatusText('');
    }
  };

  const savingsPercent = processedImage
    ? Math.max(
        0,
        Math.round(
          ((processedImage.originalSize - processedImage.compressedSize) /
            processedImage.originalSize) *
            100
        )
      )
    : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleModalClose}
      title={editProduct ? t.productModal.editTitle : t.productModal.addTitle}
      description={editProduct ? t.productModal.editDesc : t.productModal.addDesc}
      className="max-w-xl"
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={handleModalClose}
            disabled={saving}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={saving || isProcessingImage}
            onClick={handleConfirm}
          >
            {saving ? (statusText || t.common.saving) : t.common.confirm}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Hidden native file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Dynamic Image Upload & Preview Interactive Box */}
        {isProcessingImage ? (
          <div className="sm:col-span-2 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#A9D2D6] bg-[#E3F1F2] px-4 py-5">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#A9D2D6] border-t-[#0F6A73]" />
            <span className="text-[13px] font-semibold text-[#13262A]">
              {locale === 'vi'
                ? 'Đang tiền xử lý & tối ưu hoá WebP...'
                : 'Pre-processing & optimizing WebP image...'}
            </span>
            <span className="text-[11px] text-[#5E747A]">
              {locale === 'vi'
                ? 'Đang nén client-side bằng HTML5 Canvas...'
                : 'Compressing client-side via HTML5 Canvas...'}
            </span>
          </div>
        ) : processedImage ? (
          <div className="sm:col-span-2 flex flex-wrap items-center gap-3.5 rounded-lg border border-[#A9D2D6] bg-[#E3F1F2]/60 p-3">
            <ProductImage
              src={processedImage.previewUrl}
              alt={name || editProduct?.name || 'Product'}
              category={categories.find((c) => c.id === categoryId)?.name}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold text-[#13262A]">
                  {locale === 'vi' ? 'Ảnh đã xử lý' : 'Optimized Image'}
                </span>
                <Badge variant="default" className="px-1.5 py-0 text-[10px] font-bold tracking-wide">
                  WEBP
                </Badge>
                <span className="font-mono tabular-nums text-[11px] text-[#5E747A]">
                  {processedImage.width} × {processedImage.height}px
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono tabular-nums text-xs">
                <span className="text-[#5E747A]">
                  {formatFileSize(processedImage.originalSize)}
                </span>
                <span className="text-[#5E747A]">→</span>
                <span className="font-semibold text-[#0F6E4A]">
                  {formatFileSize(processedImage.compressedSize)}
                </span>
                <Badge variant="success" className="px-1.5 py-0 text-[10px] font-mono tabular-nums">
                  -{savingsPercent}%
                </Badge>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleChangeImage}
                title={locale === 'vi' ? 'Đổi ảnh khác' : 'Change image'}
              >
                <RefreshCw size={13} />
                <span>{locale === 'vi' ? 'Đổi ảnh' : 'Change'}</span>
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleRemoveImage}
                title={locale === 'vi' ? 'Xóa ảnh' : 'Remove image'}
              >
                <Trash2 size={13} />
                <span>{locale === 'vi' ? 'Xóa' : 'Remove'}</span>
              </Button>
            </div>
          </div>
        ) : existingImageUrl ? (
          <div className="sm:col-span-2 flex items-center gap-3.5 rounded-lg border border-[#CDD9DC] bg-[#E8EFF1] p-3">
            <ProductImage
              src={existingImageUrl}
              alt={name || editProduct?.name || 'Product'}
              category={categories.find((c) => c.id === categoryId)?.name}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 text-[13px] font-semibold text-[#13262A]">
                {locale === 'vi' ? 'Ảnh sản phẩm hiện tại' : 'Current Product Image'}
              </div>
              <span className="block break-all font-mono text-[11px] text-[#5E747A]">
                {existingImageUrl}
              </span>
            </div>
            <div className="flex shrink-0 flex-col gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleChangeImage}
                title={locale === 'vi' ? 'Đổi ảnh khác' : 'Change image'}
              >
                <RefreshCw size={13} />
                <span>{locale === 'vi' ? 'Đổi ảnh' : 'Change'}</span>
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setExistingImageUrl(null)}
                title={locale === 'vi' ? 'Xóa ảnh' : 'Remove image'}
              >
                <Trash2 size={13} />
                <span>{locale === 'vi' ? 'Xóa' : 'Remove'}</span>
              </Button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={handleDragOver}
            onDragEnter={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`sm:col-span-2 flex cursor-pointer items-center gap-3.5 rounded-lg border border-dashed px-4 py-3.5 transition-colors duration-150 ${
              isDragging
                ? 'border-[#0F6A73] bg-[#E3F1F2]'
                : 'border-[#A7BCC2] bg-[#E8EFF1] hover:border-[#0F6A73]/60 hover:bg-[#E3F1F2]/40'
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 ${
                isDragging
                  ? 'border-[#A9D2D6] bg-white text-[#0F6A73]'
                  : 'border-[#CDD9DC] bg-white text-[#0F6A73]'
              }`}
            >
              <UploadCloud size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[13px] font-semibold text-[#13262A]">
                  {locale === 'vi' ? 'Tải lên ảnh sản phẩm' : 'Upload Product Image'}
                </span>
                <span className="text-[11px] font-medium text-[#0F6A73]">
                  {locale === 'vi' ? '(Nhấp hoặc kéo thả)' : '(Click or drag & drop)'}
                </span>
              </div>
              <span className="mt-0.5 block text-[11px] text-[#5E747A]">
                {locale === 'vi'
                  ? 'Hỗ trợ JPEG, PNG, WebP (Tối đa 10MB - Tự động nén WebP max 800px)'
                  : 'Supports JPEG, PNG, WebP (Max 10MB - Auto WebP 800px)'}
              </span>
            </div>
          </div>
        )}

        {imageError && (
          <div className="sm:col-span-2 rounded-md border border-[#F8C9C9] bg-[#FEEEEE] px-3 py-2 text-xs text-[#B91C1C]">
            {imageError}
          </div>
        )}

        <label className="sm:col-span-2 flex flex-col gap-1.5 text-xs font-medium text-[#3B5258]">
          <span>{t.productModal.nameLabel}</span>
          <Input
            value={name}
            maxLength={160}
            onChange={(e) => {
              const val = e.target.value;
              setName(val);
              if (nameAlreadyEnglish) setNameEn(val);
            }}
            placeholder={t.productModal.namePlaceholder}
          />
        </label>

        <div className="sm:col-span-2 py-0.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-[#13262A]">
            <input
              type="checkbox"
              checked={nameAlreadyEnglish}
              onChange={(e) => toggleNameAlreadyEnglish(e.target.checked)}
              className="h-4 w-4 shrink-0 rounded border-[#A7BCC2] accent-[#0F6A73]"
            />
            <span>{t.productModal.alreadyEnglish}</span>
          </label>
          <p className="ml-6 mt-1 text-xs text-[#5E747A]">
            {nameAlreadyEnglish
              ? t.productModal.alreadyEnglishHint
              : t.productModal.needEnglishHint}
          </p>
        </div>

        {!nameAlreadyEnglish && (
          <label className="sm:col-span-2 flex flex-col gap-1.5 text-xs font-medium text-[#3B5258]">
            <span>{t.productModal.nameEnLabel}</span>
            <Input
              value={nameEn}
              maxLength={160}
              placeholder={t.productModal.nameEnPlaceholder}
              onChange={(e) => setNameEn(e.target.value)}
            />
          </label>
        )}

        <label className="flex flex-col gap-1.5 text-xs font-medium text-[#3B5258]">
          <span>{t.productModal.skuLabel}</span>
          <div className="flex items-stretch gap-1.5">
            <Input
              value={sku}
              maxLength={8}
              inputMode="numeric"
              onChange={(e) => setSku(e.target.value)}
              placeholder={t.productModal.skuPlaceholder}
              className="min-w-0 flex-1 font-mono tabular-nums"
            />
            <Button
              type="button"
              variant="secondary"
              size="default"
              onClick={() => setSku(generateOpaqueSku())}
              className="shrink-0 whitespace-nowrap px-2.5 text-xs"
            >
              {t.productModal.generateSku}
            </Button>
          </div>
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-[#3B5258]">
          <span>{t.productModal.categoryLabel}</span>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={SELECT_CLASS}
          >
            {categories.map((c) => {
              const catName = locale === 'vi' ? c.name : (c.name_en?.trim() || c.name);
              return (
                <option key={c.id} value={c.id}>
                  {catName}
                </option>
              );
            })}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-[#3B5258]">
          <span>{t.productModal.unitLabel}</span>
          <select
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className={SELECT_CLASS}
          >
            {units.map((u) => {
              const unitName = locale === 'vi' ? u.name : (u.name_en?.trim() || u.name);
              const unitSymbol = locale === 'vi' ? u.symbol : (u.symbol_en?.trim() || u.symbol);
              return (
                <option key={u.id} value={u.id}>
                  {unitName} ({unitSymbol})
                </option>
              );
            })}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-[#3B5258]">
          <span>{t.productModal.priceLabel}</span>
          <Input
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="font-mono tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-[#3B5258]">
          <span>{t.productModal.initialStockLabel}</span>
          <Input
            type="number"
            min="0"
            disabled={Boolean(editProduct)}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className="font-mono tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-medium text-[#3B5258]">
          <span>{t.productModal.thresholdLabel}</span>
          <Input
            type="number"
            min="0"
            value={minimum}
            onChange={(e) => setMinimum(e.target.value)}
            className="font-mono tabular-nums"
          />
        </label>
      </div>

      {saving && statusText && (
        <div className="mt-3 flex items-center gap-2 rounded-md border border-[#A9D2D6] bg-[#E3F1F2] px-3 py-2 text-[13px] text-[#0F6A73]">
          <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#A9D2D6] border-t-[#0F6A73]" />
          <span>{statusText}</span>
        </div>
      )}

      {error && (
        <div
          className="mt-3 rounded-md border border-[#F8C9C9] bg-[#FEEEEE] px-3 py-2 text-xs font-medium text-[#B91C1C]"
          role="alert"
        >
          {error}
        </div>
      )}
    </Modal>
  );
}
