import * as React from 'react';
import { cn } from '@/lib/utils/cn';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-9 w-full rounded-md border border-[#CDD9DC] bg-white px-3 py-1 text-sm text-[#13262A] placeholder:text-[#5E747A] transition-colors duration-150 hover:border-[#A7BCC2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#148590] focus-visible:border-[#148590] disabled:cursor-not-allowed disabled:bg-[#E8EFF1] disabled:text-[#5E747A]',
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export { Input };
