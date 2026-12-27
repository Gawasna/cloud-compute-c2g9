'use client';

import React, { useEffect, type ReactNode } from 'react';
import { CloseIcon } from './Icons';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  actions,
  className = '',
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#13262A]/35 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
    >
      <div
        className={`relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-[#CDD9DC] bg-white text-[#13262A] shadow-xl ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#CDD9DC] px-6 py-4">
          <div className="min-w-0">
            <h2
              id="modal-heading"
              className="text-base font-semibold leading-snug text-[#13262A]"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm leading-relaxed text-[#5E747A]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            className="close inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent text-[#5E747A] transition-colors duration-150 hover:border-[#CDD9DC] hover:bg-[#E8EFF1] hover:text-[#13262A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#148590]"
            onClick={onClose}
            aria-label="Close"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {actions && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#CDD9DC] bg-[#E8EFF1] px-6 py-3.5">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
