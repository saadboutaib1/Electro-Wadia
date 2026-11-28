import { EyeOffIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DynamicIcon, ICON_KEYS } from '@/components/brand/icon-registry'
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
import { ErrorState, Skeleton, Spinner } from '@/components/ui/feedback'
import { Field, Input, NativeSelect } from '@/components/ui/input'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { slugify } from '@/lib/utils'
import type { RepairService, ServiceKind } from '@/types/domain'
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
import { useAdminMutation, useAdminQuery } from '../use-admin'

function ServiceDialog({ value, onClose }: { value: RepairService; onClose: () => void }) {
  const { t } = useTranslation('admin')
  const [s, setS] = useState(value)
  const save = useAdminMutation((r, v: RepairService) => r.saveService(v), { onSuccess: onClose })
  const set = <K extends keyof RepairService>(k: K, v: RepairService[K]) => setS((x) => ({ ...x, [k]: v }))
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{s.id ? t('services.edit') : t('services.new')}</DialogTitle>
          <DialogDescription className="sr-only">{t('services.title')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <LocalizedField
            label={t('common.name')}
            value={s.name}
            onChange={(v) => set('name', v)}
            maxLength={120}
          />
          <LocalizedField
            label={t('categories.description')}
            value={s.description}
            onChange={(v) => set('description', v)}
            multiline
            rows={3}
            maxLength={1000}
            required={false}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('services.kind')} htmlFor="skind">
              <NativeSelect
                id="skind"
                value={s.kind}
                onChange={(e) => set('kind', e.target.value as ServiceKind)}
              >
                {(['repair', 'installation', 'electrical'] as const).map((k) => (
                  <option key={k} value={k}>
                    {t(`kinds.${k}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('services.icon')} htmlFor="sicon">
              <NativeSelect id="sicon" value={s.icon} onChange={(e) => set('icon', e.target.value)}>
                {ICON_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('services.priceFrom')} htmlFor="sprice" hint={t('services.priceFromHint')}>
              <Input
                id="sprice"
                type="number"
                min={0}
                value={s.priceFrom ?? ''}
                onChange={(e) => set('priceFrom', e.target.value === '' ? null : Number(e.target.value))}
              />
            </Field>
            <Field label={t('common.slug')} htmlFor="sslug">
              <Input
                id="sslug"
                dir="ltr"
                value={s.slug}
                placeholder={slugify(s.name.fr)}
                onChange={(e) => set('slug', e.target.value.toLowerCase())}
              />
            </Field>
          </div>
          <ImageField
            label={t('common.image')}
            value={s.imageUrl}
            onChange={(u) => set('imageUrl', u)}
            folder="misc"
          />
          <ToggleRow
            label={t('common.visible')}
            checked={s.isVisible}
            onChange={(v) => set('isVisible', v)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button disabled={!s.name.fr.trim() || save.isPending} onClick={() => save.mutate(s)}>
            {save.isPending && <Spinner />} {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function ServicesAdminPage() {
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  const locale = useLocale()
  const { data, isLoading, isError, refetch } = useAdminQuery(['services'], (r) => r.listAllServices())
  const [editing, setEditing] = useState<RepairService | null>(null)
  const remove = useAdminMutation((r, id: string) => r.deleteService(id), { success: t('toast.deleted') })
  const reorder = useAdminMutation(
    async (r, list: RepairService[]) => {
      for (const [i, s] of list.entries())
        if (s.sortOrder !== (i + 1) * 10) await r.saveService({ ...s, sortOrder: (i + 1) * 10 })
    },
    { success: false },
  )
  const list = data ?? []

  return (
    <AdminPage
      title={t('services.title')}
      actions={
        <Button
          onClick={() =>
            setEditing({
              id: '',
              slug: '',
              kind: 'repair',
              name: { fr: '', ar: '' },
              description: null,
              icon: 'wrench',
              imageUrl: null,
              priceFrom: null,
              isVisible: true,
              sortOrder: (list.length + 1) * 10,
            })
          }
        >
          <PlusIcon /> {t('services.new')}
        </Button>
      }
    >
      <Panel>
        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading ? (
          <Skeleton className="h-96" />
        ) : (
          <ul className="divide-y">
            {list.map((s, i) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="bg-repair/10 text-repair grid size-10 place-items-center rounded-xl">
                  <DynamicIcon name={s.icon} className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{tr(s.name, locale)}</p>
                  <p className="text-muted-foreground text-xs">
                    {t(`kinds.${s.kind}`)} ·{' '}
                    {s.priceFrom != null
                      ? tc('services.priceFrom', { price: formatPrice(s.priceFrom, locale) })
                      : tc('services.priceOnQuote')}
                  </p>
                </div>
                {!s.isVisible && (
                  <Badge variant="muted">
                    <EyeOffIcon /> {t('common.hidden')}
                  </Badge>
                )}
                <MoveButtons
                  first={i === 0}
                  last={i === list.length - 1}
                  onUp={() => reorder.mutate(moveItem(list, i, -1))}
                  onDown={() => reorder.mutate(moveItem(list, i, 1))}
                />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => setEditing(s)}
                  aria-label={t('actions.edit')}
                >
                  <PencilIcon className="size-4" />
                </Button>
                <ConfirmButton
                  size="icon-sm"
                  description={t('confirm.delete', { name: tr(s.name, locale) })}
                  onConfirm={() => remove.mutate(s.id)}
                  aria-label={t('actions.delete')}
                >
                  <Trash2Icon className="size-4" />
                </ConfirmButton>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {editing && <ServiceDialog value={editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  )
}
