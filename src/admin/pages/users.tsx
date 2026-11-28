import { InfoIcon, UsersIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { NativeSelect } from '@/components/ui/input'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { useLocale } from '@/i18n'
import { formatDate } from '@/lib/format'
import type { AdminRole } from '@/types/domain'
import { AdminPage, Panel } from '../admin-ui'
import { useAdminMutation, useAdminQuery, useAdminSession } from '../use-admin'

export default function UsersPage() {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const { session } = useAdminSession()
  const { data, isLoading, isError, refetch } = useAdminQuery(['users'], (r) => r.listAdminUsers())
  const setRole = useAdminMutation((r, v: { id: string; role: AdminRole | null }) =>
    r.setUserRole(v.id, v.role),
  )

  return (
    <AdminPage title={t('users.title')} subtitle={t('users.subtitle')}>
      <Alert tone="info" icon={InfoIcon} className="mb-4">
        {t('users.howTo')}
      </Alert>
      <Panel>
        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading ? (
          <Skeleton className="h-40" />
        ) : !data?.length ? (
          <EmptyState icon={UsersIcon} title={t('common.empty')} />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>{t('users.email')}</TH>
                <TH>{t('common.date')}</TH>
                <TH>{t('users.role')}</TH>
              </TR>
            </THead>
            <TBody>
              {data.map((u) => {
                const isSelf = u.id === session?.userId
                return (
                  <TR key={u.id}>
                    <TD>
                      <span className="font-medium">{u.email}</span>
                      {u.fullName && (
                        <span className="text-muted-foreground block text-xs">{u.fullName}</span>
                      )}
                      {isSelf && (
                        <Badge variant="cyan" className="ms-2">
                          {t('users.you')}
                        </Badge>
                      )}
                    </TD>
                    <TD className="text-muted-foreground">{formatDate(u.createdAt, locale)}</TD>
                    <TD>
                      <NativeSelect
                        className="h-9 w-48"
                        aria-label={t('users.setRole')}
                        value={u.role ?? ''}
                        disabled={isSelf || session?.isDemo}
                        title={isSelf ? t('users.cannotDemoteSelf') : undefined}
                        onChange={(e) =>
                          setRole.mutate({ id: u.id, role: (e.target.value || null) as AdminRole | null })
                        }
                      >
                        <option value="">{t('users.roles.none')}</option>
                        <option value="staff">{t('users.roles.staff')}</option>
                        <option value="super_admin">{t('users.roles.super_admin')}</option>
                      </NativeSelect>
                    </TD>
                  </TR>
                )
              })}
            </TBody>
          </Table>
        )}
      </Panel>
    </AdminPage>
  )
}
