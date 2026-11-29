import { Link } from 'react-router'
import { useSiteSettings } from '@/hooks/queries'
import { cn } from '@/lib/utils'

const assets = {
  light: '/branding/logo-light.webp',
  dark: '/branding/logo-dark.webp',
  icon: '/icons/icon-192.png',
}

/** Static fallback for screens that can render outside the application providers. */
export function BrandIcon({
  src = assets.icon,
  alt = 'ELECTRO WADIA',
  className,
}: {
  src?: string
  alt?: string
  className?: string
}) {
  return (
    <img
      src={src}
      alt={alt}
      width={192}
      height={192}
      className={cn('size-10 shrink-0 object-contain', className)}
    />
  )
}

interface BrandLogoProps {
  compact?: boolean
  surface?: 'theme' | 'dark' | 'light'
  homeLink?: boolean
  alt?: string
  className?: string
}

export function BrandLogo({
  compact = false,
  surface = 'theme',
  homeLink = false,
  alt,
  className,
}: BrandLogoProps) {
  const { general } = useSiteSettings()
  const label = alt ?? general.businessName
  const light = general.logoLightUrl || general.logoUrl || assets.light
  const dark = general.logoDarkUrl || general.logoUrl || assets.dark
  const image = (src: string, visibility?: string) => (
    <img
      src={src}
      alt={label}
      width={780}
      height={260}
      className={cn('size-full object-contain object-left rtl:object-right', visibility)}
    />
  )
  const content = compact ? (
    <BrandIcon src={general.appIconUrl || assets.icon} alt={label} className="size-full" />
  ) : surface !== 'theme' || light === dark ? (
    image(surface === 'dark' ? dark : light)
  ) : (
    <>
      {image(light, 'dark:hidden')}
      {image(dark, 'hidden dark:block')}
    </>
  )
  const sizing = cn(
    'block max-w-full shrink-0',
    compact ? 'size-10' : 'aspect-[3/1] w-[9rem] sm:w-[12rem] lg:w-[14rem]',
    className,
  )

  return homeLink ? (
    <Link to="/" className={cn('rounded-md', sizing)}>
      {content}
    </Link>
  ) : (
    <span className={sizing}>{content}</span>
  )
}
