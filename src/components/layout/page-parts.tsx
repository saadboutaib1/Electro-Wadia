import { ChevronRightIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { env } from '@/config/env'
import { cn } from '@/lib/utils'

export interface Crumb {
  label: string
  to?: string
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const { t } = useTranslation()
  const all: Crumb[] = [{ label: t('common.home'), to: '/' }, ...items]
  return (
    <nav aria-label={t('common.breadcrumb')} className={cn('text-sm', className)}>
      <ol className="text-muted-foreground flex flex-wrap items-center gap-1">
        {all.map((c, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRightIcon className="size-3.5 shrink-0 rtl:rotate-180" aria-hidden />}
            {c.to && i < all.length - 1 ? (
              <Link to={c.to} className="hover:text-foreground truncate">
                {c.label}
              </Link>
            ) : (
              <span
                aria-current={i === all.length - 1 ? 'page' : undefined}
                className="text-foreground truncate font-medium"
              >
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/** schema.org BreadcrumbList for SEO. */
export function breadcrumbJsonLd(items: Crumb[], homeLabel: string) {
  const all = [{ label: homeLabel, to: '/' }, ...items]
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: all.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      ...(c.to ? { item: `${env.siteUrl}${c.to}` } : {}),
    })),
  }
}

export function PageHeader({
  title,
  subtitle,
  crumbs,
  actions,
  className,
}: {
  title: ReactNode
  subtitle?: ReactNode
  crumbs?: Crumb[]
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('container-page pt-6 pb-6 sm:pt-8', className)}>
      {crumbs && <Breadcrumbs items={crumbs} className="mb-4" />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">{title}</h1>
          {subtitle && <p className="text-muted-foreground mt-2 max-w-2xl">{subtitle}</p>}
        </div>
        {actions}
      </div>
    </div>
  )
}

export function SectionHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'storefront-section-heading mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 sm:mb-7',
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
        {subtitle && <p className="text-muted-foreground mt-1 text-sm sm:text-base">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

/** Renders admin-configured links: internal paths via the router, external ones in a new tab. */
export function SmartLink({
  href,
  className,
  children,
}: {
  href: string
  className?: string
  children: ReactNode
}) {
  if (href.startsWith('/') && !href.startsWith('//')) {
    return (
      <Link to={href} className={className}>
        {children}
      </Link>
    )
  }
  const safe = /^(https?:|mailto:|tel:)/i.test(href) ? href : '#'
  return (
    <a
      href={safe}
      className={className}
      target={safe.startsWith('http') ? '_blank' : undefined}
      rel="noopener noreferrer"
    >
      {children}
    </a>
  )
}
