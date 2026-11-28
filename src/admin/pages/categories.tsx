import { EyeIcon, EyeOffIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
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
import { tr } from '@/lib/localized'
import { slugify } from '@/lib/utils'
import type { Category, SpecTemplateKey } from '@/types/domain'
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

const TEMPLATES: SpecTemplateKey[] = ['computer', 'charger', 'component', 'screen', 'camera', 'generic']

const blank = (sortOrder: number): Category => ({
  id: '',
  slug: '',
  name: { fr: '', ar: '' },
  description: null,
  parentId: null,
  imageUrl: null,
  icon: 'other',
  sortOrder,
  isVisible: true,
  isArchived: false,
  specTemplate: 'generic',
})

function CategoryDialog({ value, all, onClose }: { value: Category; all: Category[]; onClose: () => void }) {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const [c, setC] = useState(value)
  const save = useAdminMutation((r, v: Category) => r.saveCategory(v), { onSuccess: onClose })
  const set = <K extends keyof Category>(k: K, v: Category[K]) => setC((x) => ({ ...x, [k]: v }))
  // A category cannot be its own parent, nor a child of its descendants.
  const parents = all.filter((x) => x.id !== c.id && x.parentId !== c.id && !x.isArchived)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{c.id ? t('categories.edit') : t('categories.new')}</DialogTitle>
          <DialogDescription className="sr-only">{t('categories.title')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <LocalizedField
            label={t('common.name')}
            value={c.name}
            onChange={(v) => set('name', v)}
            maxLength={120}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('common.slug')} htmlFor="cslug" hint={t('common.slugHint')}>
              <Input
                id="cslug"
                dir="ltr"
                value={c.slug}
                placeholder={slugify(c.name.fr)}
                onChange={(e) => set('slug', e.target.value.toLowerCase())}
              />
            </Field>
            <Field label={t('categories.parent')} htmlFor="cparent">
              <NativeSelect
                id="cparent"
                value={c.parentId ?? ''}
                onChange={(e) => set('parentId', e.target.value || null)}
              >
                <option value="">{t('categories.noParent')}</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {tr(p.name, locale)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('categories.icon')} htmlFor="cicon">
              <div className="flex items-center gap-2">
                <span className="bg-primary/10 text-primary grid size-11 shrink-0 place-items-center rounded-xl">
                  <DynamicIcon name={c.icon} className="size-5" />
                </span>
                <NativeSelect id="cicon" value={c.icon} onChange={(e) => set('icon', e.target.value)}>
                  {ICON_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </Field>
            <Field label={t('categories.specTemplate')} htmlFor="ctpl">
              <NativeSelect
                id="ctpl"
                value={c.specTemplate}
                onChange={(e) => set('specTemplate', e.target.value as SpecTemplateKey)}
              >
                {TEMPLATES.map((k) => (
                  <option key={k} value={k}>
                    {t(`categories.templates.${k}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <LocalizedField
            label={t('categories.description')}
            value={c.description}
            onChange={(v) => set('description', v)}
            multiline
            rows={2}
            maxLength={2000}
            required={false}
          />
          <ImageField
            label={t('common.image')}
            value={c.imageUrl}
            onChange={(u) => set('imageUrl', u)}
            folder="categories"
          />
          <div className="divide-y">
            <ToggleRow
              label={t('common.visible')}
              checked={c.isVisible}
              onChange={(v) => set('isVisible', v)}
            />
            <ToggleRow
              label={t('categories.archived')}
              checked={c.isArchived}
              onChange={(v) => set('isArchived', v)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button disabled={!c.name.fr.trim() || save.isPending} onClick={() => save.mutate(c)}>
            {save.isPending && <Spinner />} {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function CategoriesPage() {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const { data, isLoading, isError, refetch } = useAdminQuery(['categories'], (r) => r.listAllCategories())
  const [editing, setEditing] = useState<Category | null>(null)
  const reorder = useAdminMutation((r, ids: string[]) => r.reorderCategories(ids), { success: false })
  const toggle = useAdminMutation((r, c: Category) => r.saveCategory({ ...c, isVisible: !c.isVisible }))
  const remove = useAdminMutation((r, id: string) => r.deleteCategory(id), { success: t('toast.deleted') })

  const all = data ?? []
  const roots = all.filter((c) => !c.parentId)
  const ordered = roots.flatMap((r) => [r, ...all.filter((c) => c.parentId === r.id)])
  const move = (c: Category, delta: number) => {
    const siblings = all.filter((x) => x.parentId === c.parentId)
    const idx = siblings.findIndex((x) => x.id === c.id)
    // Ordering is relative among siblings: renumber just this sibling group.
    reorder.mutate(moveItem(siblings, idx, delta).map((x) => x.id))
  }

  return (
    <AdminPage
      title={t('categories.title')}
      actions={
        <Button onClick={() => setEditing(blank((all.length + 1) * 10))}>
          <PlusIcon /> {t('categories.new')}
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
            {ordered.map((c) => {
              const siblings = all.filter((x) => x.parentId === c.parentId)
              const i = siblings.findIndex((x) => x.id === c.id)
              return (
                <li
                  key={c.id}
                  className="flex flex-wrap items-center gap-3 py-3"
                  style={{ paddingInlineStart: c.parentId ? '2.5rem' : undefined }}
                >
                  <span className="bg-primary/10 text-primary grid size-10 place-items-center rounded-xl">
                    <DynamicIcon name={c.icon} className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{tr(c.name, locale)}</p>
                    <p className="text-muted-foreground text-xs" dir="ltr">
                      /{c.slug}
                    </p>
                  </div>
                  {!c.isVisible && <Badge variant="muted">{t('common.hidden')}</Badge>}
                  {c.isArchived && <Badge variant="outline">{t('categories.archived')}</Badge>}
                  <MoveButtons
                    first={i === 0}
                    last={i === siblings.length - 1}
                    onUp={() => move(c, -1)}
                    onDown={() => move(c, 1)}
                  />
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => toggle.mutate(c)}
                    aria-label={c.isVisible ? t('actions.hide') : t('actions.show')}
                  >
                    {c.isVisible ? <EyeIcon className="size-4" /> : <EyeOffIcon className="size-4" />}
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => setEditing(c)}
                    aria-label={t('actions.edit')}
                  >
                    <PencilIcon className="size-4" />
                  </Button>
                  <ConfirmButton
                    size="icon-sm"
                    description={t('confirm.delete', { name: tr(c.name, locale) })}
                    onConfirm={() => remove.mutate(c.id)}
                    aria-label={t('actions.delete')}
                  >
                    <Trash2Icon className="size-4" />
                  </ConfirmButton>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
      {editing && <CategoryDialog value={editing} all={all} onClose={() => setEditing(null)} />}
    </AdminPage>
  )
}
