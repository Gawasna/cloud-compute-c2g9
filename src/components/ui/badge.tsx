import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#60A5FA] focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]',
        secondary: 'border-[#E6EBF2] bg-[#F8FAFC] text-[#475569]',
        success: 'border-[#D1FAE5] bg-[#ECFDF5] text-[#047857]',
        warning: 'border-[#FEF3C7] bg-[#FFFBEB] text-[#B45309]',
        destructive: 'border-[#FEE2E2] bg-[#FEF2F2] text-[#DC2626]',
        outline: 'border-[#E6EBF2] bg-white text-[#475569]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
