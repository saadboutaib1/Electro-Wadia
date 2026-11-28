import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-3.5',
  {
    variants: {
      variant: {
        default: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-blue-300',
        solid: 'bg-primary text-primary-foreground',
        promo: 'bg-warning text-warning-foreground',
        success: 'bg-success/12 text-success dark:bg-success/20',
        warning: 'bg-warning/12 text-warning dark:bg-warning/20',
        danger: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
        repair: 'bg-repair/10 text-repair dark:bg-repair/20 dark:text-violet-300',
        muted: 'bg-muted text-muted-foreground',
        navy: 'bg-navy text-white dark:bg-secondary',
        cyan: 'bg-cyan/15 text-[#0369a1] dark:text-cyan',
        outline: 'border border-border text-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function Badge({
  className,
  variant,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}
