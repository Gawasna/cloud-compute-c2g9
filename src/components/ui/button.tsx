'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-[#4C3FB8] text-white hover:bg-[#3B3096]',
        primary: 'bg-[#4C3FB8] text-white hover:bg-[#3B3096]',
        destructive: 'bg-[#FEEEEE] text-[#B91C1C] border border-[#F8C9C9] hover:bg-[#F8C9C9]/70',
        outline:
          'border border-[#D9DDE9] bg-white text-[#181B2C] hover:bg-[#ECEEF5] hover:border-[#BAC1D6]',
        secondary:
          'bg-[#ECEEF5] text-[#474D66] border border-[#D9DDE9] hover:bg-[#EEF0FC] hover:text-[#4C3FB8] hover:border-[#C7CCF4]',
        ghost: 'text-[#474D66] hover:bg-[#ECEEF5] hover:text-[#181B2C]',
        link: 'text-[#4C3FB8] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-md px-6 text-sm',
        icon: 'h-9 w-9',
        'icon-sm': 'h-8 w-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
