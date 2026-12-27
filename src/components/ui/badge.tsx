import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#6358D4] focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-[#C7CCF4] bg-[#EEF0FC] text-[#4C3FB8]',
        secondary: 'border-[#D9DDE9] bg-[#ECEEF5] text-[#474D66]',
        success: 'border-[#B4E3CE] bg-[#E8F7F0] text-[#0F6E4A]',
        warning: 'border-[#F6DB9E] bg-[#FEF6E6] text-[#9A5508]',
        destructive: 'border-[#F8C9C9] bg-[#FEEEEE] text-[#B91C1C]',
        outline: 'border-[#D9DDE9] bg-white text-[#474D66]',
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
