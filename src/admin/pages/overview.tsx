import {
  AlertTriangleIcon,
  BanknoteIcon,
  ClipboardListIcon,
  ClockIcon,
  PackageCheckIcon,
  PackageIcon,
  PackageXIcon,
  ShoppingCartIcon,
  XCircleIcon,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ErrorState, Skeleton } from '@/components/ui/feedback'
import { useLocale } from '@/i18n'
import { formatDate, formatNumber, formatPrice } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { DashboardStats } from '@/types/domain'
import { AdminPage, Panel } from '../admin-ui'
import { useAdminQuery } from '../use-admin'

function Stat({
  icon: Icon,
  label,
  value,
  tone = 'primary',
  to,
}: {
  icon: LucideIcon
  label: string
  value: string
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'repair'
  to?: string
}) {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/12 text-success',
    warning: 'bg-warning/12 text-warning',
    danger: 'bg-destructive/10 text-destructive',
    repair: 'bg-repair/10 text-repair',
  }
  const body = (
    <div className="border-border/70 bg-card shadow-soft hover:shadow-lift flex h-full items-center gap-4 rounded-2xl border p-4 transition">
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl', tones[tone])}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-muted-foreground truncate text-xs font-medium">{label}</p>
        <p className="text-xl font-extrabold tracking-tight tabular-nums">{value}</p>
      </div>
    </div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

const axisTick = { fill: 'var(--muted-foreground)', fontSize: 11 }

function ChartTooltip({
  active,
  payload,
  label,
  format,
}: {
  active?: boolean
  payload?: { value: number }[]
  label?: string
  format: (v: number) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-popover shadow-lift rounded-lg border px-3 py-2 text-xs">
      <p className="text-muted-foreground">{label}</p>
      <p className="text-foreground mt-0.5 font-bold tabular-nums">{format(payload[0]?.value ?? 0)}</p>
    </div>
  )
}

export default function OverviewPage() {
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  const locale = useLocale()
  const { data, isLoading, isError, refetch } = useAdminQuery(['stats'], (r) => r.getDashboardStats())

  if (isError) return <ErrorState onRetry={() => void refetch()} />

  const s = data as DashboardStats | undefined
  const n = (v: number | undefined) => formatNumber(v ?? 0, locale)
  const sales = (s?.salesByDay ?? []).map((d) => ({
    ...d,
    label: formatDate(d.date, locale).replace(/\s\d{4}$/, ''),
  }))
  const statuses = (s?.ordersByStatus ?? []).map((o) => ({ ...o, label: tc(`status.${o.status}`) }))

  return (
    <AdminPage title={t('overview.title')}>
      {isLoading || !s ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              icon={BanknoteIcon}
              label={t('overview.revenue')}
              value={formatPrice(s.revenue, locale)}
              tone="success"
            />
            <Stat
              icon={ShoppingCartIcon}
              label={t('overview.newOrders')}
              value={n(s.newOrders)}
              to="/admin/commandes"
            />
            <Stat
              icon={ClockIcon}
              label={t('overview.pendingOrders')}
              value={n(s.pendingOrders)}
              tone="warning"
              to="/admin/commandes?statut=pending"
            />
            <Stat
              icon={ClipboardListIcon}
              label={t('overview.serviceRequests')}
              value={n(s.openServiceRequests)}
              tone="repair"
              to="/admin/demandes"
            />
            <Stat
              icon={PackageIcon}
              label={t('overview.totalProducts')}
              value={n(s.totalProducts)}
              to="/admin/produits"
            />
            <Stat icon={PackageCheckIcon} label={t('overview.inStock')} value={n(s.inStock)} tone="success" />
            <Stat
              icon={AlertTriangleIcon}
              label={t('overview.lowStock')}
              value={n(s.lowStock)}
              tone="warning"
              to="/admin/produits?stock=low"
            />
            <Stat
              icon={PackageXIcon}
              label={t('overview.outOfStock')}
              value={n(s.outOfStock)}
              tone="danger"
              to="/admin/produits?stock=out"
            />
            <Stat
              icon={PackageCheckIcon}
              label={t('overview.completedOrders')}
              value={n(s.completedOrders)}
              tone="success"
            />
            <Stat
              icon={XCircleIcon}
              label={t('overview.cancelledOrders')}
              value={n(s.cancelledOrders)}
              tone="danger"
            />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Panel title={t('overview.salesTrend')}>
              <div className="h-64" aria-hidden>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sales} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="var(--primary)" stopOpacity={0.22} />
                        <stop offset="1" stopColor="var(--primary)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
                    <XAxis
                      dataKey="label"
                      tick={axisTick}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                      minTickGap={24}
                      reversed={locale === 'ar'}
                    />
                    <YAxis
                      tick={axisTick}
                      tickLine={false}
                      axisLine={false}
                      width={56}
                      orientation={locale === 'ar' ? 'right' : 'left'}
                      tickFormatter={(v: number) => formatNumber(v, locale)}
                    />
                    <Tooltip
                      cursor={{ stroke: 'var(--muted-foreground)', strokeWidth: 1, strokeDasharray: '3 3' }}
                      content={<ChartTooltip format={(v) => formatPrice(v, locale)} />}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="var(--primary)"
                      strokeWidth={2}
                      fill="url(#rev)"
                      activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--card)' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <table className="sr-only">
                <caption>{t('overview.salesTrend')}</caption>
                <tbody>
                  {sales.map((d) => (
                    <tr key={d.date}>
                      <th scope="row">{d.date}</th>
                      <td>{formatPrice(d.revenue, locale)}</td>
                      <td>{d.orders}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
            <Panel title={t('overview.ordersByStatus')}>
              <div className="h-64" aria-hidden>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={statuses}
                    layout="vertical"
                    margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
                    barCategoryGap={6}
                  >
                    <CartesianGrid horizontal={false} stroke="var(--border)" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={axisTick}
                      tickLine={false}
                      axisLine={false}
                      reversed={locale === 'ar'}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={96}
                      tick={axisTick}
                      tickLine={false}
                      axisLine={false}
                      orientation={locale === 'ar' ? 'right' : 'left'}
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--muted)' }}
                      content={<ChartTooltip format={(v) => formatNumber(v, locale)} />}
                    />
                    <Bar dataKey="count" fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <table className="sr-only">
                <caption>{t('overview.ordersByStatus')}</caption>
                <tbody>
                  {statuses.map((d) => (
                    <tr key={d.status}>
                      <th scope="row">{d.label}</th>
                      <td>{d.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          </div>

          <Panel title={t('overview.recentActivity')} className="mt-6">
            {s.recentActivity.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t('overview.noActivity')}</p>
            ) : (
              <ul className="divide-y text-sm">
                {s.recentActivity.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span>
                      <span className="font-medium">{a.action}</span>
                      <span className="text-muted-foreground"> · {a.entity}</span>
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {a.actorEmail ?? '—'} · {formatDate(a.createdAt, locale, true)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}
    </AdminPage>
  )
}
