import { AlertTriangleIcon, Loader2Icon, type LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BrandIcon } from '@/components/brand/logo'
import { cn } from '@/lib/utils'
import { Button } from './button'

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div aria-hidden className={cn('skeleton rounded-xl', className)} {...props} />
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2Icon aria-hidden className={cn('size-5 animate-spin', className)} />
}

export function PageLoader() {
  const { t } = useTranslation()
  return (
    <div role="status" className="text-muted-foreground grid min-h-[50vh] place-items-center">
      <div className="flex flex-col items-center gap-3">
        <BrandIcon alt="" className="size-12" />
        <Spinner className="text-primary size-7" />
        <span className="text-sm">{t('common.loading')}</span>
      </div>
    </div>
  )
}

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  text?: string
  action?: ReactNode
  className?: string
  tone?: 'primary' | 'repair' | 'muted'
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  className,
  tone = 'primary',
}: EmptyStateProps) {
  const toneCls = {
    primary: 'bg-primary/10 text-primary',
    repair: 'bg-repair/10 text-repair',
    muted: 'bg-muted text-muted-foreground',
  }[tone]
  return (
    <div className={cn('flex flex-col items-center px-6 py-14 text-center', className)}>
      <div className={cn('relative mb-5 grid size-20 place-items-center rounded-3xl', toneCls)}>
        <div className="absolute inset-0 rounded-3xl bg-current opacity-[0.06] blur-xl" />
        <Icon className="size-9" strokeWidth={1.6} />
      </div>
      <h2 className="text-lg font-bold tracking-tight">{title}</h2>
      {text && <p className="text-muted-foreground mt-1.5 max-w-sm text-sm">{text}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  )
}

export function ErrorState({
  onRetry,
  message,
  className,
}: {
  onRetry?: () => void
  message?: string
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <div role="alert" className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      <div className="bg-destructive/10 text-destructive mb-4 grid size-16 place-items-center rounded-2xl">
        <AlertTriangleIcon className="size-7" />
      </div>
      <h2 className="font-bold">{t('errors.title')}</h2>
      <p className="text-muted-foreground mt-1 max-w-sm text-sm">{message ?? t('errors.text')}</p>
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  )
}

export function Alert({
  tone = 'info',
  icon: Icon,
  children,
  className,
}: {
  tone?: 'info' | 'warning' | 'success' | 'danger'
  icon?: LucideIcon
  children: ReactNode
  className?: string
}) {
  const cls = {
    info: 'border-primary/25 bg-primary/5 text-foreground [&>svg]:text-primary',
    warning: 'border-warning/30 bg-warning/8 text-foreground [&>svg]:text-warning',
    success: 'border-success/30 bg-success/8 text-foreground [&>svg]:text-success',
    danger: 'border-destructive/30 bg-destructive/8 text-foreground [&>svg]:text-destructive',
  }[tone]
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border p-3.5 text-sm', cls, className)}
    >
      {Icon && <Icon className="mt-0.5 size-4 shrink-0" />}
      <div className="min-w-0 flex-1 leading-relaxed">{children}</div>
    </div>
  )
}
