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
      className={`toast fixed bottom-5 right-5 z-50 flex max-w-sm cursor-pointer items-center gap-2.5 rounded-lg border border-[#D9DDE9] border-l-[3px] border-l-[#4C3FB8] bg-white px-4 py-3 text-sm font-medium text-[#181B2C] shadow-lg transition-opacity duration-150 ${className}`.trim()}
      role="status"
      onClick={onClose}
    >
      <CheckCircle2Icon size={16} className="shrink-0 text-[#4C3FB8]" />
      <span className="leading-snug">{message}</span>
    </div>
  );
}
