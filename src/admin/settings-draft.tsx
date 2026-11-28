import { SaveIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/feedback'
import type { SiteSettings } from '@/types/domain'
import { useAdminMutation, useAdminQuery } from './use-admin'

/** Local editable copy of the settings document with dirty tracking and save. */
export function useSettingsDraft() {
  const query = useAdminQuery(['settings'], (r) => r.getSettings())
  const [draft, setDraft] = useState<SiteSettings | null>(null)
  useEffect(() => {
    if (query.data) setDraft(structuredClone(query.data))
  }, [query.data])
  const save = useAdminMutation((r, s: SiteSettings) => r.saveSettings(s))
  const dirty = !!draft && !!query.data && JSON.stringify(draft) !== JSON.stringify(query.data)

  /** Immutable deep update helper: `update(d => { d.general.city = 'X' })`. */
  const update = (fn: (d: SiteSettings) => void) =>
    setDraft((d) => {
      if (!d) return d
      const next = structuredClone(d)
      fn(next)
      return next
    })

  return { draft, update, save: () => draft && save.mutate(draft), saving: save.isPending, dirty, query }
}

export function SaveBar({
  dirty,
  saving,
  onSave,
  disabled,
}: {
  dirty: boolean
  saving: boolean
  onSave: () => void
  disabled?: boolean
}) {
  const { t } = useTranslation('admin')
  return (
    <div className="sticky bottom-4 z-20 mt-6 flex justify-end">
      <div className="bg-popover shadow-lift flex items-center gap-3 rounded-2xl border p-2 ps-4">
        {dirty && <span className="text-warning text-sm font-medium">{t('common.unsaved')}</span>}
        <Button onClick={onSave} disabled={!dirty || saving || disabled}>
          {saving ? <Spinner /> : <SaveIcon />}
          {saving ? t('actions.saving') : t('actions.save')}
        </Button>
      </div>
    </div>
  )
}
