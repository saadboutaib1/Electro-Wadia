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

/** Compact storefront preferences control: two languages and one theme toggle. */
export function HeaderPreferences({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const locale = useLocale()
  const { resolved, toggle } = useTheme()

  return (
    <div
      role="group"
      aria-label={`${t('lang.label')} / ${t('theme.toggle')}`}
      dir="ltr"
      className={cn(
        'border-border bg-muted/60 inline-flex h-[2.875rem] shrink-0 items-stretch overflow-hidden rounded-xl border shadow-sm',
        className,
      )}
    >
      <div role="group" aria-label={t('lang.label')} className="flex items-stretch">
        {(['fr', 'ar'] as const).map((language) => {
          const active = locale === language
          return (
            <button
              key={language}
              type="button"
              lang={language}
              onClick={() => void i18n.changeLanguage(language)}
              aria-pressed={active}
              className={cn(
                'relative grid h-full w-11 place-items-center rounded-[0.6rem] text-xs font-bold tracking-[0.04em]',
                'transition-[background-color,color,box-shadow] duration-200 ease-out',
                'focus-visible:outline-ring focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px]',
                active
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-card/60 hover:text-foreground',
              )}
            >
              {language.toUpperCase()}
              <span className="sr-only"> — {t(`lang.${language}`)}</span>
            </button>
          )
        })}
      </div>
      <span aria-hidden="true" className="border-border/80 my-2 border-s" />
      <button
        type="button"
        onClick={toggle}
        className={cn(
          'text-muted-foreground hover:bg-card/60 hover:text-foreground grid h-full w-11 place-items-center',
          'transition-[background-color,color] duration-200 ease-out',
          'focus-visible:outline-ring focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px]',
        )}
        aria-label={t('theme.toggle')}
        title={t('theme.toggle')}
      >
        {resolved === 'dark' ? (
          <SunIcon className="size-[1.15rem]" />
        ) : (
          <MoonIcon className="size-[1.15rem]" />
        )}
        <span className="sr-only">{resolved === 'dark' ? t('theme.dark') : t('theme.light')}</span>
      </button>
    </div>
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
