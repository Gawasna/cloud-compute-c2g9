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
  positive: 'text-[#0F6E4A]',
  negative: 'text-[#B91C1C]',
  neutral: 'text-[#5E747A]',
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
      className={`group flex flex-col justify-between gap-2 rounded-[8px] border border-[#CDD9DC] bg-white p-4 transition-colors duration-150 hover:border-[#A7BCC2] ${className}`.trim()}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium text-[#5E747A]">{title}</p>
          <p className="mt-1.5 font-mono text-[30px] font-bold leading-none tracking-tight text-[#13262A] tabular-nums">
            {value}
          </p>
        </div>
        {icon && (
          <span className="metric-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[#A9D2D6] bg-[#E3F1F2] text-[#0F6A73]">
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
