import { AlertTriangleIcon, ExternalLinkIcon, PlusIcon, RotateCcwIcon, Trash2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { Button } from '@/components/ui/button'
import { Checkbox, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/controls'
import { Alert, PageLoader, Spinner } from '@/components/ui/feedback'
import { Field, Input, Label, NativeSelect } from '@/components/ui/input'
import { DEFAULT_SETTINGS } from '@/config/default-settings'
import { useLocale } from '@/i18n'
import { isAccessibleButtonColor, isHexColor } from '@/lib/colors'
import { tr } from '@/lib/localized'
import { formatMoroccanPhone, normalizeMoroccanPhone } from '@/lib/phone'
import {
  buildCartMessage,
  buildContactMessage,
  buildProductMessage,
  buildServiceMessage,
  buildWhatsAppUrl,
  TEMPLATE_PLACEHOLDERS,
} from '@/lib/whatsapp'
import type {
  DeliveryMethod,
  DeliveryZone,
  PaymentMethod,
  SiteSettings,
  WhatsAppTemplates,
} from '@/types/domain'
import {
  AdminPage,
  ConfirmButton,
  ImageField,
  LocalizedField,
  MoveButtons,
  moveItem,
  Panel,
  ToggleRow,
} from '../admin-ui'
import { SaveBar, useSettingsDraft } from '../settings-draft'
import { useAdminMutation, useAdminQuery } from '../use-admin'

const httpsOrEmpty = (v: string | null) => !v || /^https:\/\/[^\s]+$/i.test(v)

function validateSettings(s: SiteSettings, t: (k: string) => string): string[] {
  const e: string[] = []
  if (!s.general.businessName.trim()) e.push(t('settings.businessName'))
  s.contact.phones.forEach(
    (p) => !/^\+212[5-7]\d{8}$/.test(p.number) && e.push(`${t('settings.phoneNumber')} : ${p.number || '—'}`),
  )
  ;[
    s.general.mapUrl,
    s.social.facebook,
    s.social.instagram,
    s.social.tiktok,
    s.social.youtube,
    ...s.social.other.map((o) => o.url),
  ].forEach((u) => !httpsOrEmpty(u) && e.push(`URL : ${u}`))
  if (s.general.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.general.email)) e.push(t('settings.email'))
  ;[s.appearance.primaryColor, s.appearance.accentColor, s.appearance.navyColor].forEach(
    (c) => !isHexColor(c) && e.push(`${t('settings.primaryColor')} : ${c}`),
  )
  if (s.commerce.maxQuantityPerItem < 1) e.push(t('settings.maxQuantity'))
  return e
}

function ColorField({
  label,
  value,
  onChange,
  checkContrast,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  checkContrast?: boolean
}) {
  const { t } = useTranslation('admin')
  const valid = isHexColor(value)
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={valid ? value : '#000000'}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="bg-card h-11 w-14 cursor-pointer rounded-lg border p-1"
          aria-label={label}
        />
        <Input
          value={value}
          dir="ltr"
          maxLength={7}
          onChange={(e) => onChange(e.target.value)}
          className="w-32 font-mono"
          aria-invalid={!valid || undefined}
          aria-label={`${label} (hex)`}
        />
        <span className="h-11 flex-1 rounded-lg" style={{ background: valid ? value : 'transparent' }} />
      </div>
      {checkContrast && valid && !isAccessibleButtonColor(value) && (
        <p className="text-warning flex items-center gap-1.5 text-xs font-medium">
          <AlertTriangleIcon className="size-3.5" /> {t('settings.contrastWarning')}
        </p>
      )}
    </div>
  )
}

function ZonesPanel() {
  const { t } = useTranslation('admin')
  const { data } = useAdminQuery(['zones'], (r) => r.listAllDeliveryZones())
  const [zones, setZones] = useState<DeliveryZone[]>([])
  useEffect(() => setZones(data ?? []), [data])
  const save = useAdminMutation((r, z: DeliveryZone[]) =>
    r.saveDeliveryZones(z.map((x, i) => ({ ...x, sortOrder: (i + 1) * 10 }))),
  )
  const dirty = JSON.stringify(zones) !== JSON.stringify(data ?? [])
  const patch = (i: number, p: Partial<DeliveryZone>) =>
    setZones((z) => z.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const invalid = zones.some((z) => !z.city.fr.trim() || z.fee < 0)
  return (
    <Panel title={t('settings.zones')}>
      <div className="grid gap-3">
        {zones.map((z, i) => (
          <div
            key={z.id}
            className="grid gap-2 rounded-xl border p-3 lg:grid-cols-[1.4fr_0.6fr_0.7fr_1fr_auto] lg:items-end"
          >
            <LocalizedField
              label={t('settings.zoneCity')}
              value={z.city}
              onChange={(v) => patch(i, { city: v })}
              maxLength={120}
            />
            <Field label={t('settings.zoneFee')} htmlFor={`zf-${z.id}`}>
              <Input
                id={`zf-${z.id}`}
                type="number"
                min={0}
                value={z.fee}
                onChange={(e) => patch(i, { fee: Math.max(0, Number(e.target.value) || 0) })}
              />
            </Field>
            <Field label={t('settings.zoneFree')} htmlFor={`zt-${z.id}`}>
              <Input
                id={`zt-${z.id}`}
                type="number"
                min={0}
                value={z.freeThreshold ?? ''}
                onChange={(e) =>
                  patch(i, { freeThreshold: e.target.value === '' ? null : Number(e.target.value) })
                }
              />
            </Field>
            <LocalizedField
              label={t('settings.zoneDelay')}
              value={z.estimatedDelay}
              onChange={(v) => patch(i, { estimatedDelay: v.fr ? v : null })}
              maxLength={120}
              required={false}
            />
            <div className="flex items-center gap-1 pb-1">
              <MoveButtons
                first={i === 0}
                last={i === zones.length - 1}
                onUp={() => setZones(moveItem(zones, i, -1))}
                onDown={() => setZones(moveItem(zones, i, 1))}
              />
              <Checkbox
                checked={z.isActive}
                onCheckedChange={(v) => patch(i, { isActive: v === true })}
                aria-label={t('settings.active')}
              />
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive"
                onClick={() => setZones(zones.filter((_, j) => j !== i))}
                aria-label={t('actions.delete')}
              >
                <Trash2Icon className="size-4" />
              </Button>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setZones([
                ...zones,
                {
                  id: `new-${crypto.randomUUID()}`,
                  city: { fr: '', ar: '' },
                  fee: 0,
                  freeThreshold: null,
                  estimatedDelay: null,
                  isActive: true,
                  sortOrder: 0,
                },
              ])
            }
          >
            <PlusIcon /> {t('settings.addZone')}
          </Button>
          <Button disabled={!dirty || invalid || save.isPending} onClick={() => save.mutate(zones)}>
            {save.isPending && <Spinner />} {t('actions.save')}
          </Button>
        </div>
      </div>
    </Panel>
  )
}

function PaymentsPanel() {
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  const { data } = useAdminQuery(['payment-methods'], (r) => r.listAllPaymentMethods())
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  useEffect(() => setMethods(data ?? []), [data])
  const save = useAdminMutation((r, m: PaymentMethod[]) => r.savePaymentMethods(m))
  const dirty = JSON.stringify(methods) !== JSON.stringify(data ?? [])
  const patch = (i: number, p: Partial<PaymentMethod>) =>
    setMethods((m) => m.map((x, j) => (j === i ? { ...x, ...p } : x)))
  return (
    <Panel title={t('settings.paymentMethods')}>
      <div className="grid gap-4">
        {methods.map((m, i) => (
          <div key={m.code} className="grid gap-3 rounded-xl border p-4">
            <ToggleRow
              label={`${tr(m.label, 'fr')} (${m.code})`}
              checked={m.isEnabled}
              onChange={(v) => patch(i, { isEnabled: v })}
            />
            <LocalizedField
              label={t('settings.paymentLabel')}
              value={m.label}
              onChange={(v) => patch(i, { label: v })}
              maxLength={120}
            />
            <LocalizedField
              label={t('settings.paymentDescription')}
              value={m.description}
              onChange={(v) => patch(i, { description: v.fr ? v : null })}
              maxLength={500}
              required={false}
            />
            <fieldset>
              <legend className="mb-2 text-sm font-medium">{t('settings.paymentDeliveryMethods')}</legend>
              <div className="flex flex-wrap gap-4">
                {(['home_delivery', 'store_pickup'] as DeliveryMethod[]).map((d) => (
                  <div key={d} className="flex items-center gap-2">
                    <Checkbox
                      id={`${m.code}-${d}`}
                      checked={m.deliveryMethods.includes(d)}
                      onCheckedChange={(v) =>
                        patch(i, {
                          deliveryMethods: v
                            ? [...new Set([...m.deliveryMethods, d])]
                            : m.deliveryMethods.filter((x) => x !== d),
                        })
                      }
                    />
                    <Label htmlFor={`${m.code}-${d}`} className="font-normal">
                      {tc(`checkout.${d}`)}
                    </Label>
                  </div>
                ))}
              </div>
            </fieldset>
          </div>
        ))}
        <div className="flex justify-end">
          <Button disabled={!dirty || save.isPending} onClick={() => save.mutate(methods)}>
            {save.isPending && <Spinner />} {t('actions.save')}
          </Button>
        </div>
      </div>
    </Panel>
  )
}

function TemplatesPanel({ s, update }: { s: SiteSettings; update: (fn: (d: SiteSettings) => void) => void }) {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const [previewLocale, setPreviewLocale] = useState(locale)
  const sample = {
    product: buildProductMessage(
      s,
      {
        name: { fr: 'PC portable (exemple)', ar: 'حاسوب محمول (مثال)' },
        sku: 'REF-001',
        price: 4990,
        quantity: 1,
        url: `${window.location.origin}/produit/exemple`,
      },
      previewLocale,
    ),
    cart: buildCartMessage(
      s,
      {
        reference: 'EW-000000-ABC123',
        lines: [{ name: { fr: 'Produit exemple', ar: 'منتج مثال' }, quantity: 2, unitPrice: 250 }],
        subtotal: 500,
        deliveryFee: 20,
        total: 520,
        customerName: 'Nom Client',
        city: 'Settat',
        deliveryMethod: 'home_delivery',
      },
      previewLocale,
    ),
    repair: buildServiceMessage(
      s,
      'repair',
      {
        reference: 'SR-000000-ABC123',
        service: 'Diagnostic',
        device: 'PC portable',
        brandModel: 'Modèle',
        problem: 'Description',
        name: 'Nom Client',
      },
      previewLocale,
    ),
    installation: buildServiceMessage(
      s,
      'installation',
      {
        reference: 'SR-000000-ABC123',
        service: 'Caméras',
        device: 'Commerce',
        problem: 'Description',
        name: 'Nom Client',
      },
      previewLocale,
    ),
    contact: buildContactMessage(s, previewLocale),
  } satisfies Record<keyof WhatsAppTemplates, string>
  const testNumber = s.contact.phones.find((p) => p.id === s.whatsapp.activeOrderPhoneId)?.number

  return (
    <Panel
      title={t('settings.templates')}
      description={t('settings.templateHint')}
      actions={
        <NativeSelect
          className="h-9 w-36"
          value={previewLocale}
          onChange={(e) => setPreviewLocale(e.target.value as 'fr' | 'ar')}
          aria-label={t('settings.preview')}
        >
          <option value="fr">FR</option>
          <option value="ar">AR</option>
        </NativeSelect>
      }
    >
      <div className="grid gap-6">
        {(Object.keys(TEMPLATE_PLACEHOLDERS) as (keyof WhatsAppTemplates)[]).map((k) => (
          <div key={k} className="grid gap-3 rounded-xl border p-4 lg:grid-cols-[1.6fr_1fr]">
            <div className="grid gap-2">
              <LocalizedField
                label={t(`settings.templateNames.${k}`)}
                value={s.whatsapp.templates[k]}
                onChange={(v) => update((d) => void (d.whatsapp.templates[k] = v))}
                multiline
                rows={8}
                maxLength={2000}
              />
              <p className="text-muted-foreground text-xs" dir="ltr">
                {t('settings.placeholders', {
                  list: TEMPLATE_PLACEHOLDERS[k].map((p) => `{${p}}`).join(' '),
                })}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground mb-1.5 text-xs font-semibold uppercase">
                {t('settings.preview')}
              </p>
              <pre
                dir={previewLocale === 'ar' ? 'rtl' : 'ltr'}
                className="max-h-72 overflow-auto rounded-xl bg-[#e7ffdb] p-3 font-sans text-xs leading-relaxed whitespace-pre-wrap text-[#0b1726]"
              >
                {sample[k]}
              </pre>
              {testNumber && (
                <Button variant="whatsapp" size="sm" className="mt-2" asChild>
                  <a href={buildWhatsAppUrl(testNumber, sample[k])} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon className="size-4" /> {t('settings.testLink')}
                  </a>
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )
}

export default function SettingsPage() {
  const { t } = useTranslation('admin')
  const { draft: s, update, save, saving, dirty } = useSettingsDraft()
  const [phoneInputs, setPhoneInputs] = useState<Record<string, string>>({})
  if (!s) return <PageLoader />
  const errors = validateSettings(s, t as unknown as (k: string) => string)
  const waPhones = s.contact.phones.filter((p) => p.hasWhatsApp)

  return (
    <AdminPage title={t('settings.title')}>
      <Tabs defaultValue="general">
        <TabsList>
          {(
            [
              'general',
              'contact',
              'whatsapp',
              'appearance',
              'commerce',
              'delivery',
              'payment',
              'social',
              'seo',
            ] as const
          ).map((k) => (
            <TabsTrigger key={k} value={k}>
              {t(`settings.tabs.${k}`)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="general" className="grid gap-6">
          <Panel className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('settings.businessName')} htmlFor="bn">
                <Input
                  id="bn"
                  value={s.general.businessName}
                  maxLength={80}
                  onChange={(e) => update((d) => void (d.general.businessName = e.target.value))}
                />
              </Field>
              <Field label={t('settings.city')} htmlFor="city">
                <Input
                  id="city"
                  value={s.general.city}
                  maxLength={80}
                  onChange={(e) => update((d) => void (d.general.city = e.target.value))}
                />
              </Field>
            </div>
            <LocalizedField
              label={t('settings.slogan')}
              value={s.general.slogan}
              onChange={(v) => update((d) => void (d.general.slogan = v))}
              maxLength={120}
            />
            <LocalizedField
              label={t('settings.description')}
              value={s.general.description}
              onChange={(v) => update((d) => void (d.general.description = v))}
              multiline
              rows={3}
              maxLength={1000}
            />
            <LocalizedField
              label={t('settings.address')}
              value={s.general.address}
              onChange={(v) => update((d) => void (d.general.address = v))}
              maxLength={200}
            />
            <LocalizedField
              label={t('settings.hours')}
              value={s.general.hours}
              onChange={(v) => update((d) => void (d.general.hours = v.fr.trim() ? v : null))}
              multiline
              rows={3}
              maxLength={300}
              required={false}
              hint={t('settings.hoursHint')}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('settings.mapUrl')} htmlFor="map">
                <Input
                  id="map"
                  dir="ltr"
                  type="url"
                  placeholder="https://maps.google.com/…"
                  value={s.general.mapUrl ?? ''}
                  onChange={(e) => update((d) => void (d.general.mapUrl = e.target.value.trim() || null))}
                />
              </Field>
              <Field label={t('settings.email')} htmlFor="email">
                <Input
                  id="email"
                  dir="ltr"
                  type="email"
                  value={s.general.email ?? ''}
                  onChange={(e) => update((d) => void (d.general.email = e.target.value.trim() || null))}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ImageField
                label={t('settings.logo')}
                value={s.general.logoUrl}
                onChange={(u) => update((d) => void (d.general.logoUrl = u))}
                folder="branding"
              />
              <ImageField
                label={t('settings.logoLight')}
                value={s.general.logoLightUrl}
                onChange={(u) => update((d) => void (d.general.logoLightUrl = u))}
                folder="branding"
              />
              <ImageField
                label={t('settings.logoDark')}
                value={s.general.logoDarkUrl}
                onChange={(u) => update((d) => void (d.general.logoDarkUrl = u))}
                folder="branding"
              />
              <ImageField
                label={t('settings.appIcon')}
                value={s.general.appIconUrl}
                onChange={(u) => update((d) => void (d.general.appIconUrl = u))}
                folder="branding"
              />
              <ImageField
                label={t('settings.favicon')}
                value={s.general.faviconUrl}
                onChange={(u) => update((d) => void (d.general.faviconUrl = u))}
                folder="branding"
              />
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="contact">
          <Panel title={t('settings.phones')} className="grid gap-3">
            {s.contact.phones.map((p, i) => {
              const raw = phoneInputs[p.id] ?? formatMoroccanPhone(p.number)
              const valid = normalizeMoroccanPhone(raw) !== null
              return (
                <div
                  key={p.id}
                  className="grid gap-3 rounded-xl border p-3 lg:grid-cols-[1.5fr_1fr_auto] lg:items-end"
                >
                  <LocalizedField
                    label={t('settings.phoneLabel')}
                    value={p.label}
                    onChange={(v) => update((d) => void ((d.contact.phones[i] as typeof p).label = v))}
                    maxLength={40}
                  />
                  <Field
                    label={t('settings.phoneNumber')}
                    htmlFor={`ph-${p.id}`}
                    error={valid ? undefined : t('settings.phoneNumber')}
                  >
                    <Input
                      id={`ph-${p.id}`}
                      dir="ltr"
                      type="tel"
                      value={raw}
                      onChange={(e) => {
                        const v = e.target.value
                        setPhoneInputs((x) => ({ ...x, [p.id]: v }))
                        const n = normalizeMoroccanPhone(v)
                        update((d) => void ((d.contact.phones[i] as typeof p).number = n ?? v))
                      }}
                    />
                  </Field>
                  <div className="flex items-center gap-3 pb-1">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`wa-${p.id}`}
                        checked={p.hasWhatsApp}
                        onCheckedChange={(v) =>
                          update((d) => void ((d.contact.phones[i] as typeof p).hasWhatsApp = v === true))
                        }
                      />
                      <Label htmlFor={`wa-${p.id}`}>{t('settings.hasWhatsApp')}</Label>
                    </div>
                    <ConfirmButton
                      size="icon-sm"
                      description={t('confirm.delete', { name: formatMoroccanPhone(p.number) })}
                      onConfirm={() => update((d) => void d.contact.phones.splice(i, 1))}
                      aria-label={t('actions.delete')}
                    >
                      <Trash2Icon className="size-4" />
                    </ConfirmButton>
                  </div>
                </div>
              )
            })}
            <Button
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() =>
                update(
                  (d) =>
                    void d.contact.phones.push({
                      id: `phone-${crypto.randomUUID().slice(0, 8)}`,
                      label: { fr: '', ar: '' },
                      number: '',
                      hasWhatsApp: true,
                    }),
                )
              }
            >
              <PlusIcon /> {t('settings.addPhone')}
            </Button>
          </Panel>
        </TabsContent>

        <TabsContent value="whatsapp" className="grid gap-6">
          <Panel className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('settings.activeOrderPhone')} htmlFor="waorder">
                <NativeSelect
                  id="waorder"
                  value={s.whatsapp.activeOrderPhoneId ?? ''}
                  onChange={(e) =>
                    update((d) => void (d.whatsapp.activeOrderPhoneId = e.target.value || null))
                  }
                >
                  {waPhones.map((p) => (
                    <option key={p.id} value={p.id}>
                      {tr(p.label, 'fr')} — {formatMoroccanPhone(p.number)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t('settings.contactPhone')} htmlFor="wacontact">
                <NativeSelect
                  id="wacontact"
                  value={s.whatsapp.contactPhoneId ?? ''}
                  onChange={(e) => update((d) => void (d.whatsapp.contactPhoneId = e.target.value || null))}
                >
                  {waPhones.map((p) => (
                    <option key={p.id} value={p.id}>
                      {tr(p.label, 'fr')} — {formatMoroccanPhone(p.number)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <div className="divide-y">
              <ToggleRow
                label={t('settings.floatingButton')}
                checked={s.whatsapp.floatingButton}
                onChange={(v) => update((d) => void (d.whatsapp.floatingButton = v))}
              />
              <ToggleRow
                label={t('settings.orderingEnabled')}
                checked={s.whatsapp.orderingEnabled}
                onChange={(v) => update((d) => void (d.whatsapp.orderingEnabled = v))}
              />
              <ToggleRow
                label={t('settings.productOrderEnabled')}
                checked={s.whatsapp.productOrderEnabled}
                disabled={!s.whatsapp.orderingEnabled}
                onChange={(v) => update((d) => void (d.whatsapp.productOrderEnabled = v))}
              />
              <ToggleRow
                label={t('settings.cartOrderEnabled')}
                checked={s.whatsapp.cartOrderEnabled}
                disabled={!s.whatsapp.orderingEnabled}
                onChange={(v) => update((d) => void (d.whatsapp.cartOrderEnabled = v))}
              />
              <ToggleRow
                label={t('settings.serviceRequestsEnabled')}
                checked={s.whatsapp.serviceRequestsEnabled}
                onChange={(v) => update((d) => void (d.whatsapp.serviceRequestsEnabled = v))}
              />
            </div>
          </Panel>
          <TemplatesPanel s={s} update={update} />
        </TabsContent>

        <TabsContent value="appearance">
          <Panel className="grid gap-5">
            <div className="grid gap-5 lg:grid-cols-3">
              <ColorField
                label={t('settings.primaryColor')}
                value={s.appearance.primaryColor}
                onChange={(v) => update((d) => void (d.appearance.primaryColor = v))}
                checkContrast
              />
              <ColorField
                label={t('settings.accentColor')}
                value={s.appearance.accentColor}
                onChange={(v) => update((d) => void (d.appearance.accentColor = v))}
              />
              <ColorField
                label={t('settings.navyColor')}
                value={s.appearance.navyColor}
                onChange={(v) => update((d) => void (d.appearance.navyColor = v))}
                checkContrast
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-fit"
              onClick={() =>
                update((d) => {
                  d.appearance.primaryColor = DEFAULT_SETTINGS.appearance.primaryColor
                  d.appearance.accentColor = DEFAULT_SETTINGS.appearance.accentColor
                  d.appearance.navyColor = DEFAULT_SETTINGS.appearance.navyColor
                })
              }
            >
              <RotateCcwIcon /> {t('settings.resetColors')}
            </Button>
            <Field label={t('settings.defaultTheme')} htmlFor="theme" className="max-w-xs">
              <NativeSelect
                id="theme"
                value={s.appearance.defaultTheme}
                onChange={(e) =>
                  update(
                    (d) =>
                      void (d.appearance.defaultTheme = e.target
                        .value as SiteSettings['appearance']['defaultTheme']),
                  )
                }
              >
                {(['system', 'light', 'dark'] as const).map((k) => (
                  <option key={k} value={k}>
                    {t(`settings.themes.${k}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <LocalizedField
              label={t('settings.footerNote')}
              value={s.appearance.footerNote}
              onChange={(v) => update((d) => void (d.appearance.footerNote = v.fr.trim() ? v : null))}
              maxLength={200}
              required={false}
            />
          </Panel>
        </TabsContent>

        <TabsContent value="commerce">
          <Panel className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={t('settings.minimumOrder')} htmlFor="min">
                <Input
                  id="min"
                  type="number"
                  min={0}
                  value={s.commerce.minimumOrderAmount}
                  onChange={(e) =>
                    update(
                      (d) => void (d.commerce.minimumOrderAmount = Math.max(0, Number(e.target.value) || 0)),
                    )
                  }
                />
              </Field>
              <Field
                label={t('settings.freeDeliveryThreshold')}
                htmlFor="free"
                hint={t('settings.freeDeliveryHint')}
              >
                <Input
                  id="free"
                  type="number"
                  min={0}
                  value={s.commerce.freeDeliveryThreshold ?? ''}
                  onChange={(e) =>
                    update(
                      (d) =>
                        void (d.commerce.freeDeliveryThreshold =
                          e.target.value === '' ? null : Number(e.target.value)),
                    )
                  }
                />
              </Field>
              <Field label={t('settings.maxQuantity')} htmlFor="maxq">
                <Input
                  id="maxq"
                  type="number"
                  min={1}
                  max={100}
                  value={s.commerce.maxQuantityPerItem}
                  onChange={(e) =>
                    update(
                      (d) =>
                        void (d.commerce.maxQuantityPerItem = Math.min(
                          100,
                          Math.max(1, Math.floor(Number(e.target.value) || 1)),
                        )),
                    )
                  }
                />
              </Field>
            </div>
            <div className="divide-y">
              <ToggleRow
                label={t('settings.homeDeliveryEnabled')}
                checked={s.commerce.homeDeliveryEnabled}
                onChange={(v) => update((d) => void (d.commerce.homeDeliveryEnabled = v))}
              />
              <ToggleRow
                label={t('settings.pickupEnabled')}
                checked={s.commerce.pickupEnabled}
                onChange={(v) => update((d) => void (d.commerce.pickupEnabled = v))}
              />
            </div>
            {!s.commerce.homeDeliveryEnabled && !s.commerce.pickupEnabled && (
              <Alert tone="danger" icon={AlertTriangleIcon}>
                {t('settings.homeDeliveryEnabled')} / {t('settings.pickupEnabled')}
              </Alert>
            )}
            <LocalizedField
              label={t('settings.pickupInfo')}
              value={s.commerce.pickupInfo}
              onChange={(v) => update((d) => void (d.commerce.pickupInfo = v.fr.trim() ? v : null))}
              multiline
              rows={2}
              maxLength={500}
              required={false}
            />
            <LocalizedField
              label={t('settings.deliveryInstructions')}
              value={s.commerce.deliveryInstructions}
              onChange={(v) => update((d) => void (d.commerce.deliveryInstructions = v.fr.trim() ? v : null))}
              multiline
              rows={2}
              maxLength={500}
              required={false}
            />
            <LocalizedField
              label={t('settings.confirmationMessage')}
              value={s.commerce.orderConfirmationMessage}
              onChange={(v) => update((d) => void (d.commerce.orderConfirmationMessage = v))}
              multiline
              rows={2}
              maxLength={500}
            />
          </Panel>
        </TabsContent>

        <TabsContent value="delivery">
          <ZonesPanel />
        </TabsContent>

        <TabsContent value="payment">
          <PaymentsPanel />
        </TabsContent>

        <TabsContent value="social">
          <Panel className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {(['facebook', 'instagram', 'tiktok', 'youtube'] as const).map((k) => (
                <Field key={k} label={t(`settings.${k}`)} htmlFor={`so-${k}`}>
                  <Input
                    id={`so-${k}`}
                    dir="ltr"
                    type="url"
                    placeholder="https://…"
                    value={s.social[k] ?? ''}
                    onChange={(e) => update((d) => void (d.social[k] = e.target.value.trim() || null))}
                  />
                </Field>
              ))}
            </div>
            <p className="text-sm font-semibold">{t('settings.otherLinks')}</p>
            {s.social.other.map((o, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                <Input
                  aria-label={t('settings.linkLabel')}
                  placeholder={t('settings.linkLabel')}
                  value={o.label}
                  maxLength={40}
                  onChange={(e) =>
                    update((d) => void ((d.social.other[i] as typeof o).label = e.target.value))
                  }
                />
                <Input
                  aria-label={t('settings.linkUrl')}
                  dir="ltr"
                  placeholder="https://…"
                  value={o.url}
                  onChange={(e) =>
                    update((d) => void ((d.social.other[i] as typeof o).url = e.target.value.trim()))
                  }
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive"
                  onClick={() => update((d) => void d.social.other.splice(i, 1))}
                  aria-label={t('actions.delete')}
                >
                  <Trash2Icon className="size-4" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => update((d) => void d.social.other.push({ label: '', url: '' }))}
            >
              <PlusIcon /> {t('settings.addLink')}
            </Button>
          </Panel>
        </TabsContent>

        <TabsContent value="seo">
          <Panel description={t('settings.seoHint')} className="grid gap-5">
            <LocalizedField
              label={t('settings.siteTitle')}
              value={s.seo.siteTitle}
              onChange={(v) => update((d) => void (d.seo.siteTitle = v))}
              maxLength={120}
            />
            <LocalizedField
              label={t('settings.metaDescription')}
              value={s.seo.metaDescription}
              onChange={(v) => update((d) => void (d.seo.metaDescription = v))}
              multiline
              rows={3}
              maxLength={320}
            />
            <ImageField
              label={t('settings.ogImage')}
              value={s.seo.ogImageUrl}
              onChange={(u) => update((d) => void (d.seo.ogImageUrl = u))}
              folder="branding"
            />
            <Button variant="link" asChild className="w-fit px-0">
              <a href="/" target="_blank" rel="noopener noreferrer">
                <ExternalLinkIcon /> {t('viewStore')}
              </a>
            </Button>
          </Panel>
        </TabsContent>
      </Tabs>

      {errors.length > 0 && (
        <Alert tone="danger" icon={AlertTriangleIcon} className="mt-6">
          {errors.join(' · ')}
        </Alert>
      )}
      <SaveBar dirty={dirty} saving={saving} onSave={save} disabled={errors.length > 0} />
    </AdminPage>
  )
}
