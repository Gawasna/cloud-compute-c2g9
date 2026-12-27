'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';
import { useI18n } from '@/lib/i18n';
import { ArchiveIcon } from './Icons';
import { Button } from './button';

export interface EmptyStateProps {
  message?: string;
  icon?: React.ReactNode;
  actionText?: string;
  onAction?: () => void;
  className?: string;
}

export default function EmptyState({
  message,
  icon,
  actionText,
  onAction,
  className = '',
}: EmptyStateProps) {
  const { locale } = useI18n();
  const defaultMessage = locale === 'vi' ? 'Không có dữ liệu phù hợp.' : 'No matching data found.';
  const renderedIcon = icon ?? <ArchiveIcon size={22} />;

  return (
    <div
      className={cn(
        'empty-state-container flex flex-col items-center justify-center px-4 py-10 text-center',
        className
      )}
    >
      <div className="empty-state-icon mb-3 flex h-12 w-12 items-center justify-center rounded-lg border border-[#CDD9DC] bg-[#E8EFF1] text-[#5E747A]">
        {renderedIcon}
      </div>
      <p className="mb-4 max-w-sm text-sm text-[#5E747A]">
        {message || defaultMessage}
      </p>
      {actionText && onAction && (
        <Button type="button" variant="secondary" size="sm" onClick={onAction}>
          {actionText}
        </Button>
      )}
    </div>
  );
}
