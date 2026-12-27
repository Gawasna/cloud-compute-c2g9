import * as React from 'react';
import { cn } from '@/lib/utils/cn';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-9 w-full rounded-md border border-[#D9DDE9] bg-white px-3 py-1 text-sm text-[#181B2C] placeholder:text-[#68708A] transition-colors duration-150 hover:border-[#BAC1D6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6358D4] focus-visible:border-[#6358D4] disabled:cursor-not-allowed disabled:bg-[#ECEEF5] disabled:text-[#68708A]',
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export { Input };
