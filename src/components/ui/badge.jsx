/**
 * Status and category Badge primitive styled with Deep Forest, Rupee Gold, and Cream tokens.
 */
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[#0B3B34] text-[#FAF7EE]',
        emerald: 'border-[#0B3B34]/15 bg-[#EDF6F3] text-[#0B3B34]',
        emeraldSolid: 'border-transparent bg-[#F2B134] text-[#0B3B34]',
        amber: 'border-[#F2B134]/40 bg-[#FEF6E4] text-[#8A5A00]',
        blue: 'border-sky-200 bg-sky-50 text-sky-900',
        slate: 'border-[#E5DFCE] bg-[#F5F1E6] text-[#3D5C56]',
        outline: 'border-[#D4CCB7] bg-white text-[#3D5C56]',
      },
    },
    defaultVariants: {
      variant: 'slate',
    },
  }
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
