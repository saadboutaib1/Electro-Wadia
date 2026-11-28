import { ClockIcon, MapPinIcon, PhoneIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/logo'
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
      <h2 className="mb-4 text-sm font-semibold tracking-wide text-white">{title}</h2>
      <ul className="grid gap-2.5 text-sm text-white/65">{children}</ul>
    </div>
  )
}

const linkCls = 'transition-colors hover:text-white'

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
    <footer className="bg-navy mt-16 text-white dark:bg-[#030a14]">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            {tr(s.general.description, locale)}
          </p>
          {(social.length > 0 || wa.contactUrl || s.social.other.length > 0) && (
            <div className="mt-5">
              <p className="mb-2.5 text-xs font-semibold tracking-wider text-white/50 uppercase">
                {t('footer.followUs')}
              </p>
              <div className="flex flex-wrap gap-2">
                {wa.contactUrl && (
                  <a
                    href={wa.contactUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="hover:bg-whatsapp grid size-10 place-items-center rounded-xl bg-white/8 transition"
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
                    className="hover:bg-primary grid size-10 place-items-center rounded-xl bg-white/8 transition"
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
                    className="hover:bg-primary inline-flex h-10 items-center rounded-xl bg-white/8 px-3 text-xs font-semibold transition"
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
                <PhoneIcon className="text-cyan size-4" />
                {formatMoroccanPhone(p.number)}
              </a>
            </li>
          ))}
          <li className="flex items-start gap-2.5">
            <MapPinIcon className="text-cyan mt-0.5 size-4 shrink-0" />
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
              <ClockIcon className="text-cyan mt-0.5 size-4 shrink-0" />
              <span className="whitespace-pre-line">{tr(s.general.hours, locale)}</span>
            </li>
          )}
          <li className="mt-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-relaxed">
            <span className="mb-1 block font-semibold text-white">{t('footer.payment')}</span>
            {t('footer.paymentText')}
          </li>
        </Col>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 pb-24 text-xs text-white/50 sm:flex-row lg:pb-5">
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
