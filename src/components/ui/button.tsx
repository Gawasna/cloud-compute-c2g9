'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#148590] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-[#0F6A73] text-white hover:bg-[#0B5259]',
        primary: 'bg-[#0F6A73] text-white hover:bg-[#0B5259]',
        destructive: 'bg-[#FEEEEE] text-[#B91C1C] border border-[#F8C9C9] hover:bg-[#F8C9C9]/70',
        outline:
          'border border-[#CDD9DC] bg-white text-[#13262A] hover:bg-[#E8EFF1] hover:border-[#A7BCC2]',
        secondary:
          'bg-[#E8EFF1] text-[#3B5258] border border-[#CDD9DC] hover:bg-[#E3F1F2] hover:text-[#0F6A73] hover:border-[#A9D2D6]',
        ghost: 'text-[#3B5258] hover:bg-[#E8EFF1] hover:text-[#13262A]',
        link: 'text-[#0F6A73] underline-offset-4 hover:underline',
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
