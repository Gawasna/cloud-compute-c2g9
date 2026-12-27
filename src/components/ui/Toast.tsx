import React from 'react';
import { CheckCircle2Icon } from './Icons';

export interface ToastProps {
  message: string;
  onClose?: () => void;
  className?: string;
}

export default function Toast({ message, onClose, className = '' }: ToastProps) {
  if (!message) return null;
  return (
    <div
      className={`toast fixed bottom-5 right-5 z-50 flex max-w-sm cursor-pointer items-center gap-2.5 rounded-lg border border-[#E6EBF2] border-l-[3px] border-l-[#2563EB] bg-white px-4 py-3 text-sm font-medium text-[#1E293B] shadow-lg transition-opacity duration-150 ${className}`.trim()}
      role="status"
      onClick={onClose}
    >
      <CheckCircle2Icon size={16} className="shrink-0 text-[#2563EB]" />
      <span className="leading-snug">{message}</span>
    </div>
  );
}
