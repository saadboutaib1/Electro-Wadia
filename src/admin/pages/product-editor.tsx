import { ArrowLeftIcon, PlusIcon, SaveIcon, Trash2Icon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/controls'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Alert, ErrorState, PageLoader, Spinner } from '@/components/ui/feedback'
import { Field, Input, NativeSelect } from '@/components/ui/input'
import type { AdminProductInput } from '@/data'
import { useLocale } from '@/i18n'
import { formatDate, formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { specFieldsFor } from '@/lib/spec-templates'
import { slugify } from '@/lib/utils'
import type { AdminProduct, ProductSpec } from '@/types/domain'
import { AdminPage, ImagesField, LocalizedField, Panel, ToggleRow } from '../admin-ui'
import { useAdminMutation, useAdminQuery } from '../use-admin'

const EMPTY: AdminProductInput = {
  slug: '',
  sku: '',
  brandId: null,
  categoryId: '',
  name: { fr: '', ar: '' },
  shortDescription: null,
  description: null,
  images: [],
  price: null,
  priceOnRequest: false,
  promoPrice: null,
  promoStartsAt: null,
  promoEndsAt: null,
  stock: 0,
  lowStockThreshold: 3,
  availabilityMode: 'auto',
  condition: 'new',
  warranty: null,
  specs: [],
  isFeatured: false,
  isNewArrival: true,
  status: 'draft',
  seoTitle: null,
  seoDescription: null,
  purchaseCost: null,
}

/** ISO ⇄ <input type="datetime-local"> */
const toLocal = (iso: string | null) =>
  iso
    ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    : ''
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null)
const numOrNull = (v: string) => (v.trim() === '' ? null : Number(v))

function StockDialog({
  product,
  open,
  onOpenChange,
}: {
  product: AdminProduct
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const [delta, setDelta] = useState('')
  const [note, setNote] = useState('')
  const { data: moves } = useAdminQuery(
    ['movements', product.id],
    (r) => r.listInventoryMovements(product.id),
    { enabled: open },
  )
  const adjust = useAdminMutation(
    (r, v: { delta: number; note: string }) => r.adjustStock(product.id, v.delta, v.note || null),
    {
      onSuccess: () => {
        setDelta('')
        setNote('')
      },
    },
  )
  const d = Number(delta)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('products.stockAdjust')}</DialogTitle>
          <DialogDescription>
            {tr(product.name, locale)} — {t('products.stock')} : {product.stock}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
          <Field label={t('products.stockAdjustDelta')} htmlFor="delta">
            <Input
              id="delta"
              inputMode="numeric"
              value={delta}
              onChange={(e) => setDelta(e.target.value.replace(/[^\d-]/g, ''))}
              placeholder="+5 / -2"
            />
          </Field>
          <Field label={t('products.stockAdjustNote')} htmlFor="note">
            <Input id="note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button
            disabled={!Number.isInteger(d) || d === 0 || product.stock + d < 0 || adjust.isPending}
            onClick={() => adjust.mutate({ delta: d, note })}
          >
            {adjust.isPending && <Spinner />} {t('actions.save')}
          </Button>
        </DialogFooter>
        <div>
          <p className="mb-2 text-sm font-semibold">{t('products.stockMovements')}</p>
          <ul className="max-h-56 divide-y overflow-y-auto text-sm">
            {(moves ?? []).map((m) => (
              <li key={m.id} className="flex justify-between gap-2 py-2">
                <span
                  className={m.delta > 0 ? 'text-success font-semibold' : 'text-destructive font-semibold'}
                >
                  {m.delta > 0 ? `+${m.delta}` : m.delta}
                </span>
                <span className="text-muted-foreground flex-1 truncate">{m.note ?? m.reason}</span>
                <span className="text-muted-foreground text-xs">{formatDate(m.createdAt, locale, true)}</span>
              </li>
            ))}
            {moves?.length === 0 && <li className="text-muted-foreground py-2">{t('common.empty')}</li>}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default function ProductEditorPage() {
  const { id } = useParams()
  const isNew = !id
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  const locale = useLocale()
  const navigate = useNavigate()
  const [form, setForm] = useState<AdminProductInput>(EMPTY)
  const [errors, setErrors] = useState<string[]>([])
  const [stockOpen, setStockOpen] = useState(false)

  const { data: categories } = useAdminQuery(['categories'], (r) => r.listAllCategories())
  const { data: brands } = useAdminQuery(['brands'], (r) => r.listAllBrands())
  const product = useAdminQuery(['product', id], (r) => r.getProduct(id as string), { enabled: !isNew })

  useEffect(() => {
    if (product.data) {
      const { id: pid, createdAt: _c, updatedAt: _u, salesCount: _s, isDemo: _d, ...rest } = product.data
      setForm({ ...rest, id: pid })
    }
  }, [product.data])

  const save = useAdminMutation((r, input: AdminProductInput) => r.saveProduct(input), {
    onSuccess: (p) => isNew && navigate(`/admin/produits/${p.id}`, { replace: true }),
  })

  const set = <K extends keyof AdminProductInput>(k: K, v: AdminProductInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }))
  const category = categories?.find((c) => c.id === form.categoryId)
  const templateFields = useMemo(
    () => specFieldsFor(category?.specTemplate ?? 'generic'),
    [category?.specTemplate],
  )
  const customSpecs = form.specs.filter((s) => !templateFields.some((f) => f.key === s.key))

  const specValue = (key: string) => form.specs.find((s) => s.key === key)?.value ?? ''
  const setSpec = (spec: ProductSpec) =>
    setForm((f) => {
      const others = f.specs.filter((s) => s.key !== spec.key)
      return {
        ...f,
        specs:
          spec.value === '' && !spec.key.startsWith('custom:')
            ? others
            : [...others, spec].map((s, i) => ({ ...s, sortOrder: i })),
      }
    })

  const validate = (): string[] => {
    const e: string[] = []
    if (form.name.fr.trim().length < 2) e.push(`${t('products.name')} (FR)`)
    if (!form.sku.trim()) e.push(t('products.sku'))
    if (!form.categoryId) e.push(t('products.category'))
    if (!form.priceOnRequest && (form.price == null || form.price < 0)) e.push(t('products.priceRequired'))
    if (
      form.promoPrice != null &&
      (form.price == null || form.promoPrice <= 0 || form.promoPrice >= form.price)
    )
      e.push(t('products.promoInvalid'))
    if (form.stock < 0 || !Number.isInteger(form.stock)) e.push(t('products.stockQty'))
    return e
  }

  const onSave = () => {
    const e = validate()
    setErrors(e)
    if (e.length) {
      toast.error(e[0])
      return
    }
    save.mutate({
      ...form,
      slug: slugify(form.slug || form.name.fr),
      sku: form.sku.trim(),
      price: form.priceOnRequest && form.price == null ? null : form.price,
      specs: form.specs.filter((s) => s.value.trim() && s.label.fr.trim()),
    })
  }

  if (!isNew && product.isLoading) return <PageLoader />
  if (!isNew && (product.isError || product.data === null))
    return <ErrorState onRetry={() => void product.refetch()} />

  const margin =
    form.purchaseCost != null && form.price != null
      ? (form.promoPrice ?? form.price) - form.purchaseCost
      : null

  return (
    <AdminPage
      title={isNew ? t('products.new') : t('products.edit')}
      subtitle={isNew ? undefined : tr(form.name, locale)}
      actions={
        <>
          <Button variant="outline" asChild>
            <Link to="/admin/produits">
              <ArrowLeftIcon className="rtl:rotate-180" /> {t('actions.back')}
            </Link>
          </Button>
          {!isNew && form.status === 'published' && (
            <Button variant="ghost" asChild>
              <Link to={`/produit/${form.slug}`} target="_blank">
                {t('actions.view')}
              </Link>
            </Button>
          )}
          <Button onClick={onSave} disabled={save.isPending}>
            {save.isPending ? <Spinner /> : <SaveIcon />}
            {save.isPending ? t('actions.saving') : t('actions.save')}
          </Button>
        </>
      }
    >
      {errors.length > 0 && (
        <Alert tone="danger" className="mb-4">
          {errors.join(' · ')}
        </Alert>
      )}
      <Tabs defaultValue="general">
        <TabsList>
          {(['general', 'media', 'pricing', 'specs', 'seo'] as const).map((k) => (
            <TabsTrigger key={k} value={k}>
              {t(`products.tabs.${k}`)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="general" className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <Panel className="grid gap-5">
            <LocalizedField
              label={t('products.name')}
              value={form.name}
              onChange={(v) => set('name', v)}
              maxLength={200}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('products.sku')} htmlFor="sku">
                <Input
                  id="sku"
                  value={form.sku}
                  maxLength={60}
                  onChange={(e) => set('sku', e.target.value)}
                  dir="ltr"
                />
              </Field>
              <Field label={t('common.slug')} htmlFor="slug" hint={t('common.slugHint')}>
                <Input
                  id="slug"
                  value={form.slug}
                  maxLength={120}
                  placeholder={slugify(form.name.fr)}
                  onChange={(e) => set('slug', e.target.value.toLowerCase())}
                  dir="ltr"
                />
              </Field>
            </div>
            <LocalizedField
              label={t('products.shortDescription')}
              value={form.shortDescription}
              onChange={(v) => set('shortDescription', v)}
              multiline
              rows={2}
              maxLength={500}
              required={false}
            />
            <LocalizedField
              label={t('products.description')}
              value={form.description}
              onChange={(v) => set('description', v)}
              multiline
              rows={8}
              maxLength={10000}
              required={false}
              hint={t('common.markdownHint')}
            />
            <LocalizedField
              label={t('products.warranty')}
              value={form.warranty}
              onChange={(v) => set('warranty', v)}
              maxLength={300}
              required={false}
              hint={t('products.warrantyHint')}
            />
          </Panel>
          <div className="grid h-fit gap-6">
            <Panel className="grid gap-4">
              <Field label={t('products.status')} htmlFor="status">
                <NativeSelect
                  id="status"
                  value={form.status}
                  onChange={(e) => set('status', e.target.value as AdminProduct['status'])}
                >
                  {(['draft', 'published', 'archived'] as const).map((s) => (
                    <option key={s} value={s}>
                      {t(`products.statuses.${s}`)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t('products.category')} htmlFor="category">
                <NativeSelect
                  id="category"
                  value={form.categoryId}
                  onChange={(e) => set('categoryId', e.target.value)}
                >
                  <option value="">—</option>
                  {categories
                    ?.filter((c) => !c.isArchived)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.parentId ? '— ' : ''}
                        {tr(c.name, locale)}
                      </option>
                    ))}
                </NativeSelect>
              </Field>
              <Field label={t('products.brand')} htmlFor="brand">
                <NativeSelect
                  id="brand"
                  value={form.brandId ?? ''}
                  onChange={(e) => set('brandId', e.target.value || null)}
                >
                  <option value="">{t('common.none')}</option>
                  {brands?.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t('products.condition')} htmlFor="condition">
                <NativeSelect
                  id="condition"
                  value={form.condition}
                  onChange={(e) => set('condition', e.target.value as AdminProduct['condition'])}
                >
                  {(['new', 'refurbished', 'used'] as const).map((c) => (
                    <option key={c} value={c}>
                      {tc(`condition.${c}`)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <div className="divide-y">
                <ToggleRow
                  label={t('products.featured')}
                  checked={form.isFeatured}
                  onChange={(v) => set('isFeatured', v)}
                />
                <ToggleRow
                  label={t('products.newArrival')}
                  checked={form.isNewArrival}
                  onChange={(v) => set('isNewArrival', v)}
                />
              </div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="media">
          <Panel title={t('products.images')}>
            <ImagesField images={form.images} onChange={(imgs) => set('images', imgs)} />
          </Panel>
        </TabsContent>

        <TabsContent value="pricing" className="grid gap-6 lg:grid-cols-2">
          <Panel title={t('products.price')} className="grid gap-4">
            <ToggleRow
              label={t('products.priceOnRequest')}
              description={t('products.priceOnRequestHint')}
              checked={form.priceOnRequest}
              onChange={(v) => set('priceOnRequest', v)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('products.regularPrice')} htmlFor="price">
                <Input
                  id="price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.price ?? ''}
                  onChange={(e) => set('price', numOrNull(e.target.value))}
                />
              </Field>
              <Field label={t('products.promoPrice')} htmlFor="promo" optional={tc('common.optional')}>
                <Input
                  id="promo"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.promoPrice ?? ''}
                  onChange={(e) => set('promoPrice', numOrNull(e.target.value))}
                />
              </Field>
              <Field label={t('products.promoStart')} htmlFor="ps">
                <Input
                  id="ps"
                  type="datetime-local"
                  value={toLocal(form.promoStartsAt)}
                  onChange={(e) => set('promoStartsAt', fromLocal(e.target.value))}
                />
              </Field>
              <Field label={t('products.promoEnd')} htmlFor="pe">
                <Input
                  id="pe"
                  type="datetime-local"
                  value={toLocal(form.promoEndsAt)}
                  onChange={(e) => set('promoEndsAt', fromLocal(e.target.value))}
                />
              </Field>
              <Field label={t('products.purchaseCost')} htmlFor="cost" hint={t('products.purchaseCostHint')}>
                <Input
                  id="cost"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.purchaseCost ?? ''}
                  onChange={(e) => set('purchaseCost', numOrNull(e.target.value))}
                />
              </Field>
            </div>
            {margin != null && (
              <p className="text-muted-foreground text-sm font-semibold">
                {t('products.margin', { value: formatPrice(margin, locale) })}
              </p>
            )}
          </Panel>
          <Panel title={t('products.stock')} className="grid h-fit gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t('products.stockQty')}
                htmlFor="stock"
                hint={isNew ? undefined : t('products.stockAdjust')}
              >
                <Input
                  id="stock"
                  type="number"
                  min={0}
                  step={1}
                  value={form.stock}
                  onChange={(e) => set('stock', Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                />
              </Field>
              <Field label={t('products.lowStockThreshold')} htmlFor="low">
                <Input
                  id="low"
                  type="number"
                  min={0}
                  step={1}
                  value={form.lowStockThreshold}
                  onChange={(e) =>
                    set('lowStockThreshold', Math.max(0, Math.floor(Number(e.target.value) || 0)))
                  }
                />
              </Field>
            </div>
            <Field label={t('products.availability')} htmlFor="avail">
              <NativeSelect
                id="avail"
                value={form.availabilityMode}
                onChange={(e) => set('availabilityMode', e.target.value as AdminProduct['availabilityMode'])}
              >
                {(['auto', 'on_order', 'unavailable'] as const).map((m) => (
                  <option key={m} value={m}>
                    {t(`products.availabilityModes.${m}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {!isNew && product.data && (
              <Button variant="outline" onClick={() => setStockOpen(true)}>
                {t('products.stockAdjust')} · {t('products.stockMovements')}
              </Button>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="specs">
          <Panel
            title={t('products.specs')}
            description={
              category
                ? t('products.specsTemplate', { name: t(`categories.templates.${category.specTemplate}`) })
                : undefined
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {templateFields.map((f) => (
                <Field
                  key={f.key}
                  label={tr(f.label, locale)}
                  htmlFor={`spec-${f.key}`}
                  optional={tc('common.optional')}
                >
                  <Input
                    id={`spec-${f.key}`}
                    value={specValue(f.key)}
                    placeholder={f.placeholder}
                    maxLength={300}
                    onChange={(e) =>
                      setSpec({ key: f.key, label: f.label, value: e.target.value, sortOrder: 0 })
                    }
                  />
                </Field>
              ))}
            </div>
            <div className="mt-6 grid gap-3">
              {customSpecs.map((s) => (
                <div key={s.key} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <Input
                    aria-label={t('products.customLabel')}
                    placeholder={t('products.customLabel')}
                    value={s.label.fr}
                    maxLength={120}
                    onChange={(e) => setSpec({ ...s, label: { fr: e.target.value, ar: s.label.ar } })}
                  />
                  <Input
                    aria-label={t('products.value')}
                    placeholder={t('products.value')}
                    value={s.value}
                    maxLength={300}
                    onChange={(e) => setSpec({ ...s, value: e.target.value })}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() =>
                      set(
                        'specs',
                        form.specs.filter((x) => x.key !== s.key),
                      )
                    }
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
                onClick={() =>
                  set('specs', [
                    ...form.specs,
                    {
                      key: `custom:${crypto.randomUUID().slice(0, 8)}`,
                      label: { fr: '', ar: null },
                      value: '',
                      sortOrder: form.specs.length,
                    },
                  ])
                }
              >
                <PlusIcon /> {t('products.addCustomSpec')}
              </Button>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="seo">
          <Panel title={t('products.tabs.seo')} description={t('products.seoHint')} className="grid gap-5">
            <LocalizedField
              label={t('products.seoTitle')}
              value={form.seoTitle}
              onChange={(v) => set('seoTitle', v)}
              maxLength={120}
              required={false}
            />
            <LocalizedField
              label={t('products.seoDescription')}
              value={form.seoDescription}
              onChange={(v) => set('seoDescription', v)}
              multiline
              rows={3}
              maxLength={320}
              required={false}
            />
          </Panel>
        </TabsContent>
      </Tabs>
      {!isNew && product.data && (
        <StockDialog product={product.data} open={stockOpen} onOpenChange={setStockOpen} />
      )}
    </AdminPage>
  )
}
