import { ClockIcon, MapPinIcon, PhoneIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { BrandLogo } from '@/components/brand/logo'
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  WhatsAppIcon,
  YouTubeIcon,
} from '@/components/brand/social-icons'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useCategories } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { formatMoroccanPhone, telHref } from '@/lib/phone'

function Col({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-base font-bold">{title}</h2>
      <ul className="text-muted-foreground grid gap-3 text-sm leading-relaxed">{children}</ul>
    </div>
  )
}

const linkCls = 'transition-colors hover:text-primary'

const HELP_LINKS = [
  ['/services/reparation', 'nav.repair'],
  ['/services/installation', 'nav.installation'],
  ['/devis', 'nav.quote'],
  ['/a-propos', 'nav.about'],
  ['/faq', 'nav.faq'],
  ['/livraison', 'nav.delivery'],
  ['/retours-garantie', 'nav.returns'],
  ['/conditions-generales', 'nav.terms'],
  ['/confidentialite', 'nav.privacy'],
] as const

export function Footer() {
  const { t } = useTranslation()
  const locale = useLocale()
  const wa = useWhatsApp()
  const s = wa.settings
  const { data: categories } = useCategories()
  const year = new Date().getFullYear()
  const social = [
    { url: s.social.facebook, label: 'Facebook', Icon: FacebookIcon },
    { url: s.social.instagram, label: 'Instagram', Icon: InstagramIcon },
    { url: s.social.tiktok, label: 'TikTok', Icon: TikTokIcon },
    { url: s.social.youtube, label: 'YouTube', Icon: YouTubeIcon },
  ].filter((x) => x.url)

  return (
    <footer className="storefront-footer text-foreground mt-16 border-t sm:mt-24">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-2 sm:gap-10 sm:py-16 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <BrandLogo homeLink />
          <p className="text-muted-foreground mt-5 max-w-sm text-base leading-relaxed">
            {tr(s.general.description, locale)}
          </p>
          {(social.length > 0 || wa.contactUrl || s.social.other.length > 0) && (
            <div className="mt-5">
              <p className="text-muted-foreground mb-2.5 text-xs font-semibold tracking-wider uppercase">
                {t('footer.followUs')}
              </p>
              <div className="flex flex-wrap gap-2">
                {wa.contactUrl && (
                  <a
                    href={wa.contactUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="bg-muted hover:bg-whatsapp hover:text-whatsapp-foreground grid size-11 place-items-center rounded-xl transition-colors"
                  >
                    <WhatsAppIcon className="size-5" />
                  </a>
                )}
                {social.map(({ url, label, Icon }) => (
                  <a
                    key={label}
                    href={url as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="bg-muted hover:bg-primary hover:text-primary-foreground grid size-11 place-items-center rounded-xl transition-colors"
                  >
                    <Icon className="size-5" />
                  </a>
                ))}
                {s.social.other.map((o) => (
                  <a
                    key={o.url}
                    href={o.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-muted hover:bg-primary hover:text-primary-foreground inline-flex min-h-11 max-w-full items-center rounded-xl px-3 text-xs font-semibold wrap-anywhere transition-colors"
                  >
                    {o.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <Col title={t('footer.shop')}>
          {(categories ?? [])
            .filter((c) => !c.parentId)
            .slice(0, 7)
            .map((c) => (
              <li key={c.id}>
                <Link to={`/categorie/${c.slug}`} className={linkCls}>
                  {tr(c.name, locale)}
                </Link>
              </li>
            ))}
          <li>
            <Link to="/promotions" className={linkCls}>
              {t('nav.promotions')}
            </Link>
          </li>
        </Col>

        <Col title={t('footer.help')}>
          {HELP_LINKS.map(([to, key]) => (
            <li key={to}>
              <Link to={to} className={linkCls}>
                {t(key)}
              </Link>
            </li>
          ))}
        </Col>

        <Col title={t('footer.contact')}>
          {s.contact.phones.map((p) => (
            <li key={p.id}>
              <a href={telHref(p.number)} className={`${linkCls} inline-flex items-center gap-2.5`} dir="ltr">
                <PhoneIcon className="text-primary size-4" />
                {formatMoroccanPhone(p.number)}
              </a>
            </li>
          ))}
          <li className="flex items-start gap-2.5">
            <MapPinIcon className="text-primary mt-0.5 size-4 shrink-0" />
            {s.general.mapUrl ? (
              <a href={s.general.mapUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>
                {tr(s.general.address, locale)}
              </a>
            ) : (
              <span>{tr(s.general.address, locale)}</span>
            )}
          </li>
          {s.general.hours && (
            <li className="flex items-start gap-2.5">
              <ClockIcon className="text-primary mt-0.5 size-4 shrink-0" />
              <span className="whitespace-pre-line">{tr(s.general.hours, locale)}</span>
            </li>
          )}
          <li className="bg-muted mt-2 rounded-xl border p-3 text-xs leading-relaxed">
            <span className="text-foreground mb-1 block font-semibold">{t('footer.payment')}</span>
            {t('footer.paymentText')}
          </li>
        </Col>
      </div>
      <div className="border-t">
        <div className="container-page text-muted-foreground flex flex-col items-center justify-between gap-2 py-5 pb-24 text-xs sm:flex-row lg:pb-5">
          <p>
            © {year} {s.general.businessName}. {t('footer.rights')}
          </p>
          {s.appearance.footerNote && <p>{tr(s.appearance.footerNote, locale)}</p>}
          <p>{tr(s.general.slogan, locale)}</p>
        </div>
      </div>
    </footer>
  )
}
