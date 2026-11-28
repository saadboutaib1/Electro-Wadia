import { ExternalLinkIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/controls'
import { ErrorState, PageLoader } from '@/components/ui/feedback'
import type { ContentPage, ContentPageSlug } from '@/types/domain'
import { AdminPage, LocalizedField, Panel, ToggleRow } from '../admin-ui'
import { SaveBar } from '../settings-draft'
import { useAdminMutation, useAdminQuery } from '../use-admin'

const SLUGS: ContentPageSlug[] = ['about', 'faq', 'delivery', 'returns', 'terms', 'privacy', 'contact']
const PATHS: Record<ContentPageSlug, string> = {
  about: '/a-propos',
  faq: '/faq',
  delivery: '/livraison',
  returns: '/retours-garantie',
  terms: '/conditions-generales',
  privacy: '/confidentialite',
  contact: '/contact',
}

export default function PagesAdminPage() {
  const { t } = useTranslation('admin')
  const { data, isLoading, isError, refetch } = useAdminQuery(['pages'], (r) => r.listPages())
  const [slug, setSlug] = useState<ContentPageSlug>('about')
  const [draft, setDraft] = useState<ContentPage | null>(null)
  const original = data?.find((p) => p.slug === slug) ?? null
  useEffect(() => setDraft(original ? structuredClone(original) : null), [original])
  const save = useAdminMutation((r, p: ContentPage) => r.savePage(p))

  if (isLoading) return <PageLoader />
  if (isError) return <ErrorState onRetry={() => void refetch()} />

  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(original)

  return (
    <AdminPage title={t('pages.title')} subtitle={t('pages.subtitle')}>
      <Tabs value={slug} onValueChange={(v) => setSlug(v as ContentPageSlug)}>
        <TabsList className="mb-4">
          {SLUGS.map((s) => (
            <TabsTrigger key={s} value={s}>
              {t(`pages.slugs.${s}`)}
              {data?.find((p) => p.slug === s && !p.isApproved) && (
                <span className="bg-warning size-1.5 rounded-full" aria-label={t('pages.draft')} />
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {draft && (
        <Panel
          className="grid gap-5"
          actions={
            <div className="flex items-center gap-2">
              <Badge variant={draft.isApproved ? 'success' : 'warning'}>
                {draft.isApproved ? t('pages.approved') : t('pages.draft')}
              </Badge>
              <Button variant="ghost" size="sm" asChild>
                <Link to={PATHS[slug]} target="_blank">
                  <ExternalLinkIcon /> {t('actions.view')}
                </Link>
              </Button>
            </div>
          }
        >
          <LocalizedField
            label={t('pages.pageTitle')}
            value={draft.title}
            onChange={(v) => setDraft({ ...draft, title: v })}
            maxLength={160}
          />
          <LocalizedField
            label={t('pages.body')}
            value={draft.body}
            onChange={(v) => setDraft({ ...draft, body: v })}
            multiline
            rows={16}
            maxLength={30000}
            hint={`${t('common.markdownHint')}${slug === 'faq' ? ` ${t('pages.faqHint')}` : ''}`}
          />
          <LocalizedField
            label={t('settings.metaDescription')}
            value={draft.seoDescription}
            onChange={(v) => setDraft({ ...draft, seoDescription: v.fr ? v : null })}
            maxLength={320}
            required={false}
          />
          <ToggleRow
            label={t('pages.approved')}
            description={t('pages.approvedHint')}
            checked={draft.isApproved}
            onChange={(v) => setDraft({ ...draft, isApproved: v })}
          />
        </Panel>
      )}
      <SaveBar dirty={dirty} saving={save.isPending} onSave={() => draft && save.mutate(draft)} />
    </AdminPage>
  )
}
