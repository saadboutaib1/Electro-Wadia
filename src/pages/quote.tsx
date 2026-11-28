import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2Icon, SendIcon } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { PageHeader } from '@/components/layout/page-parts'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/feedback'
import { Field, fieldAria, Input, NativeSelect, Textarea } from '@/components/ui/input'
import { OrderError } from '@/data/repository'
import { LIMITS } from '@/data/schemas'
import { openWhatsAppUrl, useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useCreateServiceRequest, useServices } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { isValidMoroccanPhone } from '@/lib/phone'
import { cn, uuid } from '@/lib/utils'
import { buildServiceMessage } from '@/lib/whatsapp'
import type { OrderSource, ServiceKind } from '@/types/domain'

const KINDS: ServiceKind[] = ['repair', 'installation', 'electrical']

export default function QuotePage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const [params] = useSearchParams()
  const wa = useWhatsApp()
  const { data: services = [] } = useServices()
  const create = useCreateServiceRequest()
  const key = useRef(uuid())
  const [done, setDone] = useState<string | null>(null)
  const [sending, setSending] = useState<OrderSource | null>(null)
  const initialKind = KINDS.includes(params.get('type') as ServiceKind)
    ? (params.get('type') as ServiceKind)
    : 'repair'

  const schema = useMemo(
    () =>
      z.object({
        kind: z.enum(['repair', 'installation', 'electrical']),
        serviceId: z.string(),
        customerName: z.string().trim().min(2, t('validation.nameMin')).max(LIMITS.name),
        customerPhone: z.string().refine(isValidMoroccanPhone, t('validation.phone')),
        deviceType: z.string().trim().min(2, t('validation.required')).max(LIMITS.device),
        brandModel: z.string().trim().max(LIMITS.brandModel),
        description: z
          .string()
          .trim()
          .min(10, t('validation.descriptionMin'))
          .max(LIMITS.description, t('validation.tooLong', { max: LIMITS.description })),
        website: z.string().max(0),
      }),
    [t],
  )
  type V = z.infer<typeof schema>
  const { register, handleSubmit, control, reset, formState } = useForm<V>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: initialKind,
      serviceId: params.get('service') ?? '',
      customerName: '',
      customerPhone: '',
      deviceType: '',
      brandModel: '',
      description: '',
      website: '',
    },
  })
  const errors = formState.errors
  const kind = useWatch({ control, name: 'kind' })
  const options = services.filter((s) => s.kind === kind)

  const submit = (channel: OrderSource) =>
    handleSubmit(async (v) => {
      setSending(channel)
      try {
        const res = await create.mutateAsync({
          idempotencyKey: key.current,
          kind: v.kind,
          serviceId: v.serviceId || null,
          customerName: v.customerName,
          customerPhone: v.customerPhone,
          deviceType: v.deviceType,
          brandModel: v.brandModel || null,
          description: v.description,
          channel,
          locale,
          website: v.website,
        })
        key.current = uuid()
        if (channel === 'whatsapp') {
          const service = services.find((s) => s.id === v.serviceId)
          const url = wa.serviceUrl(
            buildServiceMessage(
              wa.settings,
              v.kind === 'repair' ? 'repair' : 'installation',
              {
                reference: res.reference,
                service: service ? tr(service.name, locale) : null,
                device: v.deviceType,
                brandModel: v.brandModel || null,
                problem: v.description,
                name: v.customerName,
              },
              locale,
            ),
          )
          if (url) openWhatsAppUrl(url)
        }
        setDone(res.reference)
        reset()
      } catch (err) {
        toast.error(
          err instanceof OrderError && err.code === 'rate_limit'
            ? t('checkout.errorRateLimit')
            : t('quote.error'),
        )
      } finally {
        setSending(null)
      }
    })

  return (
    <>
      <Seo title={t('quote.title')} description={t('quote.subtitle')} />
      <PageHeader
        title={t('quote.title')}
        subtitle={t('quote.subtitle')}
        crumbs={[{ label: t('nav.services'), to: '/services/reparation' }, { label: t('quote.title') }]}
      />
      <div className="container-page max-w-3xl">
        {done ? (
          <div
            className="border-border/70 bg-card shadow-soft rounded-3xl border p-8 text-center"
            role="status"
          >
            <CheckCircle2Icon className="text-success animate-pop mx-auto size-14" />
            <h2 className="mt-4 text-2xl font-extrabold">{t('quote.successTitle')}</h2>
            <p className="text-muted-foreground mt-2">{t('quote.successText', { reference: done })}</p>
            <Button className="mt-6" variant="outline" onClick={() => setDone(null)}>
              {t('quote.another')}
            </Button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={submit('website')}
            className="border-border/70 bg-card shadow-soft space-y-5 rounded-3xl border p-5 sm:p-8"
          >
            <fieldset>
              <legend className="mb-3 text-sm font-medium">{t('quote.type')}</legend>
              <div className="grid grid-cols-3 gap-2">
                {KINDS.map((k) => (
                  <label
                    key={k}
                    className={cn(
                      'cursor-pointer rounded-xl border-2 px-3 py-3 text-center text-sm font-semibold transition',
                      kind === k
                        ? 'border-repair bg-repair/8 text-repair'
                        : 'border-border hover:border-repair/40',
                    )}
                  >
                    <input type="radio" value={k} {...register('kind')} className="sr-only" />
                    {t(`services.kind.${k}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label={t('quote.service')} htmlFor="serviceId" optional={t('common.optional')}>
              <NativeSelect {...register('serviceId')} id="serviceId">
                <option value="">{t('quote.chooseService')}</option>
                {options.map((s) => (
                  <option key={s.id} value={s.id}>
                    {tr(s.name, locale)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t('checkout.fullName')}
                htmlFor="customerName"
                error={errors.customerName?.message}
              >
                <Input
                  {...register('customerName')}
                  {...fieldAria('customerName', errors.customerName?.message)}
                  autoComplete="name"
                  maxLength={LIMITS.name}
                />
              </Field>
              <Field
                label={t('checkout.phone')}
                htmlFor="customerPhone"
                error={errors.customerPhone?.message}
                hint={t('checkout.phoneHint')}
              >
                <Input
                  {...register('customerPhone')}
                  {...fieldAria('customerPhone', errors.customerPhone?.message, true)}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  dir="ltr"
                  maxLength={20}
                />
              </Field>
              <Field label={t('quote.deviceType')} htmlFor="deviceType" error={errors.deviceType?.message}>
                <Input
                  {...register('deviceType')}
                  {...fieldAria('deviceType', errors.deviceType?.message)}
                  placeholder={t('quote.deviceTypePlaceholder')}
                  maxLength={LIMITS.device}
                />
              </Field>
              <Field label={t('quote.brandModel')} htmlFor="brandModel" optional={t('common.optional')}>
                <Input
                  {...register('brandModel')}
                  id="brandModel"
                  placeholder={t('quote.brandModelPlaceholder')}
                  maxLength={LIMITS.brandModel}
                />
              </Field>
            </div>
            <Field label={t('quote.description')} htmlFor="description" error={errors.description?.message}>
              <Textarea
                {...register('description')}
                {...fieldAria('description', errors.description?.message)}
                rows={5}
                placeholder={t('quote.descriptionPlaceholder')}
                maxLength={LIMITS.description}
              />
            </Field>
            <div aria-hidden className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor="website-q">Website</label>
              <input id="website-q" tabIndex={-1} autoComplete="off" {...register('website')} />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" size="lg" variant="repair" className="flex-1" disabled={sending !== null}>
                {sending === 'website' ? <Spinner /> : <SendIcon />}
                {sending === 'website' ? t('quote.submitting') : t('quote.submit')}
              </Button>
              {wa.canRequestService && (
                <Button
                  type="button"
                  size="lg"
                  variant="whatsapp"
                  className="flex-1"
                  disabled={sending !== null}
                  onClick={submit('whatsapp')}
                >
                  {sending === 'whatsapp' ? <Spinner /> : <WhatsAppIcon className="size-5" />}
                  {t('quote.viaWhatsApp')}
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </>
  )
}
