import { LanguagesIcon, MoonIcon, ShoppingBagIcon, SunIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useCartCount } from '@/features/cart/cart-store'
import { useTheme } from '@/features/theme/theme-provider'
import { ui } from '@/features/ui/ui-store'
import { useLocale } from '@/i18n'
import { cn } from '@/lib/utils'

export function LanguageSwitcher({
  className,
  variant = 'pill',
}: {
  className?: string
  variant?: 'pill' | 'ghost'
}) {
  const { t, i18n } = useTranslation()
  const locale = useLocale()
  const next = locale === 'fr' ? 'ar' : 'fr'
  if (variant === 'ghost') {
    return (
      <Button
        variant="ghost"
        size="icon"
        className={className}
        onClick={() => void i18n.changeLanguage(next)}
        aria-label={t('lang.switchTo')}
        title={t('lang.switchTo')}
      >
        <LanguagesIcon />
      </Button>
    )
  }
  return (
    <div
      role="group"
      aria-label={t('lang.label')}
      className={cn(
        'border-border bg-muted/60 inline-flex rounded-xl border p-0.5 text-xs font-bold',
        className,
      )}
    >
      {(['fr', 'ar'] as const).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          onClick={() => void i18n.changeLanguage(l)}
          aria-pressed={locale === l}
          className={cn(
            'h-9 min-w-10 rounded-[0.6rem] px-2.5 transition',
            locale === l
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {l === 'fr' ? 'FR' : 'ع'}
          <span className="sr-only"> — {t(`lang.${l}`)}</span>
        </button>
      ))}
    </div>
  )
}

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { resolved, toggle } = useTheme()
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      className={className}
      aria-label={t('theme.toggle')}
      title={t('theme.toggle')}
    >
      <SunIcon className="hidden dark:block" />
      <MoonIcon className="dark:hidden" />
      <span className="sr-only">{resolved === 'dark' ? t('theme.dark') : t('theme.light')}</span>
    </Button>
  )
}

/** Cart button with a counter that "pops" when the quantity changes. */
export function CartButton({ className }: { className?: string }) {
  const { t } = useTranslation()
  const count = useCartCount()
  const prev = useRef(count)
  const [bump, setBump] = useState(false)

  useEffect(() => {
    if (count > prev.current) setBump(true)
    prev.current = count
  }, [count])

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={ui.openCart}
      className={cn('relative', className)}
      aria-label={t('header.openCart', { count })}
    >
      <ShoppingBagIcon className={cn(bump && 'animate-pop')} onAnimationEnd={() => setBump(false)} />
      {count > 0 && (
        <span
          key={count}
          className="bg-primary text-primary-foreground ring-card animate-pop absolute -end-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[0.68rem] font-bold ring-2"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Button>
  )
}
