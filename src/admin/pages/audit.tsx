import { HistoryIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { useLocale } from '@/i18n'
import { formatDate } from '@/lib/format'
import { AdminPage, Panel } from '../admin-ui'
import { useAdminQuery } from '../use-admin'

export default function AuditPage() {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const { data, isLoading, isError, refetch } = useAdminQuery(['audit'], (r) => r.listAuditLogs(200))
  return (
    <AdminPage title={t('audit.title')}>
      <Panel>
        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading ? (
          <Skeleton className="h-96" />
        ) : !data?.length ? (
          <EmptyState icon={HistoryIcon} title={t('overview.noActivity')} />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>{t('common.date')}</TH>
                <TH>{t('audit.actor')}</TH>
                <TH>{t('audit.action')}</TH>
                <TH>{t('audit.entity')}</TH>
                <TH>{t('audit.details')}</TH>
              </TR>
            </THead>
            <TBody>
              {data.map((a) => (
                <TR key={a.id}>
                  <TD className="text-muted-foreground whitespace-nowrap">
                    {formatDate(a.createdAt, locale, true)}
                  </TD>
                  <TD>{a.actorEmail ?? '—'}</TD>
                  <TD className="font-medium">{a.action}</TD>
                  <TD className="text-muted-foreground text-xs" dir="ltr">
                    {a.entity}
                    {a.entityId ? ` · ${a.entityId.slice(0, 12)}` : ''}
                  </TD>
                  <TD
                    className="text-muted-foreground max-w-xs truncate text-xs"
                    dir="ltr"
                    title={a.details ? JSON.stringify(a.details) : ''}
                  >
                    {a.details ? JSON.stringify(a.details) : ''}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
    </AdminPage>
  )
}
