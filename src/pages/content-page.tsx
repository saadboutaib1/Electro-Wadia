import { FileWarningIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/page-parts'
import { Seo } from '@/components/seo'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/controls'
import { Alert, ErrorState, Skeleton } from '@/components/ui/feedback'
import { usePage } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { parseFaq, SafeMarkdown } from '@/lib/markdown'
import type { ContentPageSlug } from '@/types/domain'

/** About, FAQ, delivery and legal pages — editable in Admin → Pages, rendered without HTML. */
export default function ContentPage({ slug }: { slug: ContentPageSlug }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { data: page, isLoading, isError, refetch } = usePage(slug)

  if (isError) return <ErrorState onRetry={() => void refetch()} className="py-20" />
  const title = page ? tr(page.title, locale) : ''
  const body = page ? tr(page.body, locale) : ''
  const faq = slug === 'faq' ? parseFaq(body) : []

  return (
    <>
      {page && (
        <Seo
          title={title}
          description={tr(page.seoDescription, locale) || body.replace(/[#*\-[\]()]/g, '').slice(0, 160)}
          jsonLd={
            faq.length
              ? {
                  '@context': 'https://schema.org',
                  '@type': 'FAQPage',
                  mainEntity: faq.map((f) => ({
                    '@type': 'Question',
                    name: f.question,
                    acceptedAnswer: { '@type': 'Answer', text: f.answer },
                  })),
                }
              : undefined
          }
        />
      )}
      <PageHeader title={title || ' '} crumbs={[{ label: title }]} />
      <div className="container-page max-w-3xl">
        {page && !page.isApproved && (
          <Alert tone="warning" icon={FileWarningIcon} className="mb-6">
            {t('common.draftNotice')}
          </Alert>
        )}
        <div className="border-border/70 bg-card shadow-soft rounded-3xl border p-6 sm:p-10">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ) : faq.length ? (
            <Accordion type="multiple">
              {faq.map((f, i) => (
                <AccordionItem key={i} value={String(i)}>
                  <AccordionTrigger>{f.question}</AccordionTrigger>
                  <AccordionContent>
                    <SafeMarkdown source={f.answer} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <SafeMarkdown source={body} />
          )}
        </div>
      </div>
    </>
  )
}
