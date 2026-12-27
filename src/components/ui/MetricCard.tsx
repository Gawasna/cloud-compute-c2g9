import React from 'react';

export interface MetricCardProps {
  title: string;
  value: string | number;
  changeText?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
  className?: string;
}

const CHANGE_TONE_CLASSES: Record<NonNullable<MetricCardProps['changeType']>, string> = {
  positive: 'text-[#047857]',
  negative: 'text-[#DC2626]',
  neutral: 'text-[#64748B]',
};

export default function MetricCard({
  title,
  value,
  changeText,
  changeType = 'positive',
  icon,
  className = '',
}: MetricCardProps) {
  return (
    <div
      className={`group flex flex-col justify-between gap-2 rounded-[8px] border border-[#E6EBF2] bg-white p-4 transition-colors duration-150 hover:border-[#CBD5E1] ${className}`.trim()}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium text-[#64748B]">{title}</p>
          <p className="mt-1.5 font-mono text-[26px] font-bold leading-none tracking-tight text-[#1E293B] tabular-nums">
            {value}
          </p>
        </div>
        {icon && (
          <span className="metric-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#DBEAFE] bg-[#EFF6FF] text-[#2563EB]">
            {icon}
          </span>
        )}
      </div>
      {changeText && (
        <p className={`text-[11px] font-medium ${CHANGE_TONE_CLASSES[changeType]}`}>
          {changeText}
        </p>
      )}
    </div>
  );
}
