import { ClipboardListIcon, PhoneIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState, ErrorState, Skeleton, Spinner } from '@/components/ui/feedback'
import { Field, NativeSelect, Textarea } from '@/components/ui/input'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { useLocale } from '@/i18n'
import { formatDate } from '@/lib/format'
import { tr } from '@/lib/localized'
import { formatMoroccanPhone, telHref } from '@/lib/phone'
import { buildWhatsAppUrl } from '@/lib/whatsapp'
import {
  SERVICE_REQUEST_STATUSES,
  type ServiceKind,
  type ServiceRequest,
  type ServiceRequestStatus,
} from '@/types/domain'
import { AdminPage, AdminSearch, Pager, Panel } from '../admin-ui'
import { useAdminMutation, useAdminQuery } from '../use-admin'

const TONE: Record<ServiceRequestStatus, 'warning' | 'default' | 'cyan' | 'repair' | 'success' | 'danger'> = {
  new: 'warning',
  in_review: 'default',
  quoted: 'cyan',
  in_progress: 'repair',
  completed: 'success',
  cancelled: 'danger',
}

function RequestDialog({
  req,
  serviceName,
  onClose,
}: {
  req: ServiceRequest
  serviceName: string
  onClose: () => void
}) {
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  const locale = useLocale()
  const [status, setStatus] = useState(req.status)
  const [notes, setNotes] = useState(req.internalNotes ?? '')
  const save = useAdminMutation(
    (r, v: { status: ServiceRequestStatus; internalNotes: string | null }) =>
      r.updateServiceRequest(req.id, v),
    { onSuccess: onClose },
  )
  const greeting =
    req.locale === 'ar'
      ? `السلام عليكم ${req.customerName}، بخصوص طلبكم ${req.reference}`
      : `Bonjour ${req.customerName}, concernant votre demande ${req.reference}`
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('requests.detail', { reference: req.reference })}</DialogTitle>
          <DialogDescription>{formatDate(req.createdAt, locale, true)}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground text-xs">{t('common.name')}</dt>
            <dd className="font-semibold">{req.customerName}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">{t('orders.phone')}</dt>
            <dd className="font-semibold" dir="ltr">
              {formatMoroccanPhone(req.customerPhone)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">{t('requests.service')}</dt>
            <dd>{serviceName || t(`kinds.${req.kind}`)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">{t('requests.device')}</dt>
            <dd>
              {req.deviceType}
              {req.brandModel ? ` — ${req.brandModel}` : ''}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted-foreground text-xs">{t('requests.description')}</dt>
            <dd className="bg-muted/60 rounded-lg p-2.5 whitespace-pre-line">{req.description}</dd>
          </div>
        </dl>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" asChild>
            <a href={telHref(req.customerPhone)}>
              <PhoneIcon /> {t('actions.call')}
            </a>
          </Button>
          <Button variant="whatsapp" asChild>
            <a href={buildWhatsAppUrl(req.customerPhone, greeting)} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="size-4" /> {t('actions.whatsapp')}
            </a>
          </Button>
        </div>
        <Field label={t('common.status')} htmlFor="rstatus">
          <NativeSelect
            id="rstatus"
            value={status}
            onChange={(e) => setStatus(e.target.value as ServiceRequestStatus)}
          >
            {SERVICE_REQUEST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {tc(`serviceStatus.${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t('requests.internalNotes')} htmlFor="rnotes" hint={t('orders.internalNotesHint')}>
          <Textarea
            id="rnotes"
            rows={3}
            value={notes}
            maxLength={4000}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
        <p className="text-muted-foreground text-xs">
          {t('requests.trackingToken')} : <code className="break-all">{req.trackingToken}</code>
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={save.isPending}
            onClick={() => save.mutate({ status, internalNotes: notes.trim() || null })}
          >
            {save.isPending && <Spinner />} {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function RequestsPage() {
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  const locale = useLocale()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ServiceRequestStatus | ''>('')
  const [kind, setKind] = useState<ServiceKind | ''>('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<ServiceRequest | null>(null)
  const debounced = useDebouncedValue(search, 300)
  const q = { search: debounced, status: status || undefined, kind: kind || undefined, page, pageSize: 20 }
  const { data, isLoading, isError, refetch } = useAdminQuery(['requests', q], (r) =>
    r.listServiceRequests(q),
  )
  const { data: services } = useAdminQuery(['services'], (r) => r.listAllServices())
  const serviceName = (id: string | null) => tr(services?.find((s) => s.id === id)?.name, locale)

  return (
    <AdminPage title={t('requests.title')}>
      <Panel>
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          <AdminSearch value={search} onChange={(v) => (setSearch(v), setPage(1))} />
          <NativeSelect
            className="h-10"
            value={status}
            onChange={(e) => (setStatus(e.target.value as ServiceRequestStatus), setPage(1))}
            aria-label={t('common.status')}
          >
            <option value="">{t('requests.filters.allStatuses')}</option>
            {SERVICE_REQUEST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {tc(`serviceStatus.${s}`)}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            className="h-10"
            value={kind}
            onChange={(e) => (setKind(e.target.value as ServiceKind), setPage(1))}
            aria-label={t('services.kind')}
          >
            <option value="">{t('requests.filters.allKinds')}</option>
            {(['repair', 'installation', 'electrical'] as const).map((k) => (
              <option key={k} value={k}>
                {t(`kinds.${k}`)}
              </option>
            ))}
          </NativeSelect>
        </div>
        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading ? (
          <Skeleton className="h-80" />
        ) : !data?.items.length ? (
          <EmptyState
            icon={ClipboardListIcon}
            tone="repair"
            title={t('common.empty')}
            text={t('common.noResults')}
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>{t('requests.reference')}</TH>
                <TH>{t('common.date')}</TH>
                <TH>{t('orders.customer')}</TH>
                <TH>{t('requests.service')}</TH>
                <TH>{t('requests.channel')}</TH>
                <TH>{t('common.status')}</TH>
              </TR>
            </THead>
            <TBody>
              {data.items.map((r) => (
                <TR key={r.id} className="cursor-pointer" onClick={() => setOpen(r)}>
                  <TD>
                    <button
                      type="button"
                      className="text-primary font-semibold hover:underline"
                      dir="ltr"
                      onClick={() => setOpen(r)}
                    >
                      {r.reference}
                    </button>
                  </TD>
                  <TD className="text-muted-foreground whitespace-nowrap">
                    {formatDate(r.createdAt, locale, true)}
                  </TD>
                  <TD>
                    <span className="block font-medium">{r.customerName}</span>
                    <span className="text-muted-foreground text-xs" dir="ltr">
                      {formatMoroccanPhone(r.customerPhone)}
                    </span>
                  </TD>
                  <TD>
                    <span className="block">{serviceName(r.serviceId) || t(`kinds.${r.kind}`)}</span>
                    <span className="text-muted-foreground text-xs">{r.deviceType}</span>
                  </TD>
                  <TD>
                    <Badge variant={r.channel === 'whatsapp' ? 'success' : 'default'}>
                      {t(`orders.sources.${r.channel}`)}
                    </Badge>
                  </TD>
                  <TD>
                    <Badge variant={TONE[r.status]}>{tc(`serviceStatus.${r.status}`)}</Badge>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
        {data && <Pager page={data.page} pageCount={data.pageCount} onChange={setPage} />}
      </Panel>
      {open && (
        <RequestDialog req={open} serviceName={serviceName(open.serviceId)} onClose={() => setOpen(null)} />
      )}
    </AdminPage>
  )
}
