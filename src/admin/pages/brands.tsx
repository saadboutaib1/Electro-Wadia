import { PencilIcon, PlusIcon, TagIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
import { Field, Input } from '@/components/ui/input'
import { slugify } from '@/lib/utils'
import type { Brand } from '@/types/domain'
import { AdminPage, ConfirmButton, ImageField, Panel, ToggleRow } from '../admin-ui'
import { useAdminMutation, useAdminQuery } from '../use-admin'

function BrandDialog({ value, onClose }: { value: Brand; onClose: () => void }) {
  const { t } = useTranslation('admin')
  const [b, setB] = useState(value)
  const save = useAdminMutation((r, v: Brand) => r.saveBrand(v), { onSuccess: onClose })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{b.id ? t('brands.edit') : t('brands.new')}</DialogTitle>
          <DialogDescription className="sr-only">{t('brands.title')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <Field label={t('common.name')} htmlFor="bname">
            <Input
              id="bname"
              value={b.name}
              maxLength={80}
              onChange={(e) => setB({ ...b, name: e.target.value })}
            />
          </Field>
          <Field label={t('common.slug')} htmlFor="bslug" hint={t('common.slugHint')}>
            <Input
              id="bslug"
              dir="ltr"
              value={b.slug}
              placeholder={slugify(b.name)}
              onChange={(e) => setB({ ...b, slug: e.target.value.toLowerCase() })}
            />
          </Field>
          <Field label={t('common.order')} htmlFor="border">
            <Input
              id="border"
              type="number"
              value={b.sortOrder}
              onChange={(e) => setB({ ...b, sortOrder: Number(e.target.value) || 0 })}
            />
          </Field>
          <ImageField
            label={t('brands.logo')}
            value={b.logoUrl}
            onChange={(u) => setB({ ...b, logoUrl: u })}
            folder="brands"
          />
          <ToggleRow
            label={t('common.visible')}
            checked={b.isVisible}
            onChange={(v) => setB({ ...b, isVisible: v })}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button disabled={!b.name.trim() || save.isPending} onClick={() => save.mutate(b)}>
            {save.isPending && <Spinner />} {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function BrandsPage() {
  const { t } = useTranslation('admin')
  const { data, isLoading, isError, refetch } = useAdminQuery(['brands'], (r) => r.listAllBrands())
  const [editing, setEditing] = useState<Brand | null>(null)
  const remove = useAdminMutation((r, id: string) => r.deleteBrand(id), { success: t('toast.deleted') })
  const brands = data ?? []
  return (
    <AdminPage
      title={t('brands.title')}
      actions={
        <Button
          onClick={() =>
            setEditing({
              id: '',
              slug: '',
              name: '',
              logoUrl: null,
              isVisible: true,
              sortOrder: (brands.length + 1) * 10,
            })
          }
        >
          <PlusIcon /> {t('brands.new')}
        </Button>
      }
    >
      <Panel>
        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading ? (
          <Skeleton className="h-64" />
        ) : brands.length === 0 ? (
          <EmptyState icon={TagIcon} title={t('common.empty')} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-xl border p-3">
                <span className="bg-muted grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg">
                  {b.logoUrl ? (
                    <img src={b.logoUrl} alt="" className="h-full w-full object-contain" />
                  ) : (
                    <TagIcon className="text-muted-foreground size-5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{b.name}</p>
                  {!b.isVisible && <Badge variant="muted">{t('common.hidden')}</Badge>}
                </div>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => setEditing(b)}
                  aria-label={t('actions.edit')}
                >
                  <PencilIcon className="size-4" />
                </Button>
                <ConfirmButton
                  size="icon-sm"
                  description={t('confirm.delete', { name: b.name })}
                  onConfirm={() => remove.mutate(b.id)}
                  aria-label={t('actions.delete')}
                >
                  <Trash2Icon className="size-4" />
                </ConfirmButton>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {editing && <BrandDialog value={editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  )
}
