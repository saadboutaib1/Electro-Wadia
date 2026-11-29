import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { PageHeader } from '@/components/layout/page-parts'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { usePage } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { SafeMarkdown } from '@/lib/markdown'
import { formatMoroccanPhone, telHref } from '@/lib/phone'
import { buildWhatsAppUrl } from '@/lib/whatsapp'

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="border-border/70 bg-card shadow-soft rounded-2xl border p-5">
      <div className="mb-3 flex items-center gap-3">
        <span className="bg-primary/10 text-primary grid size-10 place-items-center rounded-xl">{icon}</span>
        <h2 className="font-bold">{title}</h2>
      </div>
      <div className="text-muted-foreground text-sm">{children}</div>
    </div>
  )
}

export default function ContactPage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const wa = useWhatsApp()
  const g = wa.settings.general
  const { data: page } = usePage('contact')

  return (
    <>
      <Seo title={t('contact.title')} description={`${t('contact.subtitle')} ${tr(g.address, locale)}`} />
      <PageHeader
        title={t('contact.title')}
        subtitle={t('contact.subtitle')}
        crumbs={[{ label: t('contact.title') }]}
      />
      <div className="container-page grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card icon={<PhoneIcon className="size-5" />} title={t('contact.phones')}>
            <ul className="space-y-3">
              {wa.settings.contact.phones.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="block text-xs">{tr(p.label, locale)}</span>
                    <a
                      href={telHref(p.number)}
                      dir="ltr"
                      className="text-foreground hover:text-primary text-base font-bold"
                    >
                      {formatMoroccanPhone(p.number)}
                    </a>
                  </span>
                  {p.hasWhatsApp && (
                    <a
                      href={buildWhatsAppUrl(p.number)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-whatsapp grid size-9 place-items-center rounded-lg text-white"
                      aria-label={`WhatsApp ${formatMoroccanPhone(p.number)}`}
                    >
                      <WhatsAppIcon className="size-4" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Card>
          <Card icon={<MapPinIcon className="size-5" />} title={t('contact.address')}>
            <p className="text-foreground">{tr(g.address, locale)}</p>
            {g.mapUrl && (
              <Button variant="link" asChild className="mt-2">
                <a href={g.mapUrl} target="_blank" rel="noopener noreferrer">
                  {t('contact.map')}
                </a>
              </Button>
            )}
          </Card>
          <Card icon={<ClockIcon className="size-5" />} title={t('contact.hours')}>
            <p className="whitespace-pre-line">{g.hours ? tr(g.hours, locale) : t('contact.hoursNotSet')}</p>
          </Card>
          {g.email && (
            <Card icon={<MailIcon className="size-5" />} title={t('contact.email')}>
              <a href={`mailto:${g.email}`} className="text-foreground hover:text-primary font-semibold">
                {g.email}
              </a>
            </Card>
          )}
        </div>
        <div className="storefront-feature storefront-feature--green text-foreground shadow-lift rounded-3xl border p-8">
          <WhatsAppIcon className="text-success size-10" />
          <h2 className="mt-4 text-2xl font-extrabold">{t('contact.writeUs')}</h2>
          {page && <SafeMarkdown source={tr(page.body, locale)} className="text-muted-foreground mt-2" />}
          {wa.contactUrl && (
            <Button
              size="xl"
              variant="whatsapp"
              className="mt-6 w-full"
              onClick={() => wa.contactUrl && wa.open(wa.contactUrl)}
            >
              <WhatsAppIcon className="size-5" />
              {t('contact.writeUs')}
            </Button>
          )}
        </div>
      </div>
    </>
  )
}
