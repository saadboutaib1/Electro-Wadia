import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * Colour semantics (see design system in PROJECT_PLAN.md):
 * blue = primary / add to cart · green = WhatsApp & success · orange = promotions
 * purple = repair & services · red = destructive · navy = secondary premium
 */
export const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold select-none',
    'transition-[transform,background-color,box-shadow,color,border-color] duration-200 ease-out',
    'active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.15em]",
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-foreground shadow-[0_6px_16px_-6px_color-mix(in_srgb,var(--primary)_70%,transparent)] hover:brightness-110 hover:shadow-[0_10px_22px_-8px_color-mix(in_srgb,var(--primary)_80%,transparent)]',
        whatsapp:
          'bg-whatsapp text-whatsapp-foreground shadow-[0_6px_16px_-6px_rgb(22_163_74/0.6)] hover:brightness-110',
        promo:
          'bg-warning text-warning-foreground shadow-[0_6px_16px_-6px_rgb(234_88_12/0.55)] hover:brightness-110',
        repair:
          'bg-repair text-repair-foreground shadow-[0_6px_16px_-6px_rgb(124_58_237/0.55)] hover:brightness-110',
        destructive: 'bg-destructive text-destructive-foreground hover:brightness-110',
        navy: 'bg-navy text-white hover:bg-[#0d2240] dark:bg-secondary dark:hover:bg-[#1d3150]',
        outline: 'border border-input bg-card text-foreground hover:border-primary/50 hover:bg-muted',
        soft: 'bg-primary/10 text-primary hover:bg-primary/15 dark:bg-primary/15 dark:hover:bg-primary/25',
        ghost: 'text-foreground hover:bg-muted',
        link: 'h-auto px-0 text-primary underline-offset-4 hover:underline active:scale-100',
        light: 'bg-white text-navy hover:bg-white/90',
        glass: 'border border-white/20 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-11 px-4 text-sm',
        lg: 'h-12 px-6 text-base',
        xl: 'h-14 px-7 text-base',
        icon: 'size-11',
        'icon-sm': 'size-9 rounded-lg',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }

export function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...(asChild ? {} : { type: type ?? 'button' })}
      {...props}
    />
  )
}
