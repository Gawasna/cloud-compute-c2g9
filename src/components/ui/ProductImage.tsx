'use client';

import React, { useState } from 'react';
import { ImageIcon, renderCategoryIcon } from './Icons';
import { captureLooseError } from '@/lib/observability';
import { cn } from '@/lib/utils/cn';

export interface ProductImageProps {
  src?: string | null;
  alt: string;
  category?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZES = {
  sm: { boxClass: 'h-8 w-8', iconSize: 16 },
  md: { boxClass: 'h-[38px] w-[38px]', iconSize: 18 },
  lg: { boxClass: 'h-16 w-16', iconSize: 28 },
  xl: { boxClass: 'h-[88px] w-[88px]', iconSize: 36 },
};

export default function ProductImage({
  src,
  alt,
  category,
  size = 'md',
  className = '',
}: ProductImageProps) {
  const [erroredSrc, setErroredSrc] = useState<string | null>(null);
  const config = SIZES[size] || SIZES.md;

  // Normalized validity: if src is empty or matches the failed src
  const normalizedSrc = typeof src === 'string' ? src.trim() : null;
  const hasError = !normalizedSrc || erroredSrc === normalizedSrc;

  const baseClass = cn(
    'product-image-wrap relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-[6px] border border-[#E6EBF2] bg-[#F8FAFC] text-[#64748B] transition-colors duration-150',
    config.boxClass,
    className
  );

  if (normalizedSrc && !hasError) {
    return (
      <span className={baseClass}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={normalizedSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => {
            setErroredSrc(normalizedSrc);
            try {
              captureLooseError(
                new Error(`Failed to load product image for ${alt}: ${normalizedSrc}`),
                { component: 'ProductImage', sku: alt, src: normalizedSrc, category }
              );
            } catch {
              // resilient
            }
          }}
          className="block h-full w-full object-cover"
        />
      </span>
    );
  }

  // Fallback placeholder rendering with category icon or default image placeholder
  return (
    <span
      className={cn(baseClass, 'product-placeholder')}
      title={alt}
      aria-label={alt}
    >
      {category ? (
        <span className="inline-flex items-center justify-center text-[#64748B]">
          {renderCategoryIcon(category, { size: config.iconSize })}
        </span>
      ) : (
        <span className="inline-flex items-center justify-center text-[#64748B]">
          <ImageIcon size={config.iconSize} />
        </span>
      )}
    </span>
  );
}
