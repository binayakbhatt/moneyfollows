/**
 * Accessible Button primitive styled with the moneyfollows.com Deep Forest & Gold palette.
 */
import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B34] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#0B3B34] text-[#FAF7EE] hover:bg-[#0F4A41] shadow-xs',
        emerald:
          'bg-[#0B3B34] text-[#FAF7EE] hover:bg-[#0F4A41] shadow-md shadow-[#0B3B34]/15',
        gold:
          'bg-[#F2B134] text-[#0B3B34] hover:bg-[#E5A324] shadow-sm font-extrabold',
        outline:
          'border border-[#E5DFCE] bg-white text-[#0B3B34] hover:bg-[#FAF7EE] hover:border-[#0B3B34]/30',
        secondary: 'bg-[#F2EDE0] text-[#0B3B34] hover:bg-[#E8E1CF]',
        ghost: 'text-[#3D5C56] hover:bg-[#F2EDE0] hover:text-[#0B3B34]',
        destructive: 'bg-red-600 text-white hover:bg-red-700',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-12 rounded-2xl px-6 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

const Button = React.forwardRef(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';

export { Button, buttonVariants };
