import { useId } from 'react'
import { useSiteSettings } from '@/hooks/queries'
import { tr } from '@/lib/localized'
import { cn } from '@/lib/utils'
import { useLocale } from '@/i18n'

/** Emblem: rounded tile with a lightning "W". Replaced by the uploaded logo when one is configured. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn('size-10 shrink-0', className)}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0B2A5B" />
          <stop offset="1" stopColor="#071323" />
        </linearGradient>
        <linearGradient id={`${id}-bolt`} x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00BFFF" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#${id}-bg)`} />
      <rect
        x="0.75"
        y="0.75"
        width="46.5"
        height="46.5"
        rx="12.25"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.12"
        strokeWidth="1.5"
      />
      <path
        d="M9 13h6.2l3.4 13.4L23 13h4.4l4.3 13.4L35.1 13H39l-5.8 22h-4.1L25 22.6 20.9 35h-4.1L9 13Z"
        fill={`url(#${id}-bolt)`}
      />
      <path d="M27.5 6 22 19h5l-3 9 8.5-13h-5.2L30 6h-2.5Z" fill="#ffffff" />
    </svg>
  )
}

export function Logo({
  className,
  compact = false,
  inverted = false,
}: {
  className?: string
  compact?: boolean
  inverted?: boolean
}) {
  const settings = useSiteSettings()
  const locale = useLocale()
  const { logoUrl, businessName, slogan } = settings.general
  const [first, ...rest] = businessName.split(' ')

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={businessName}
        className={cn('h-10 w-auto object-contain', className)}
        width={160}
        height={40}
      />
    )
  }

  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      {!compact && (
        <span className="flex flex-col leading-none" dir="ltr">
          <span
            className={cn(
              'text-[1.05rem] font-extrabold tracking-tight',
              inverted ? 'text-white' : 'text-foreground',
            )}
          >
            {first}
            {rest.length > 0 && <span className="dark:text-cyan text-[#00a3db]"> {rest.join(' ')}</span>}
          </span>
          <span
            className={cn(
              'mt-1 text-[0.62rem] font-medium tracking-[0.14em] uppercase',
              inverted ? 'text-white/60' : 'text-muted-foreground hidden sm:block',
            )}
          >
            {tr(slogan, locale)}
          </span>
        </span>
      )}
    </span>
  )
}
