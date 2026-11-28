import { useEffect, useState } from 'react'
import { useSiteSettings } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'

/** Editable rotating announcement strip (Admin → Page d'accueil). */
export function AnnouncementBar() {
  const settings = useSiteSettings()
  const locale = useLocale()
  const { enabled, items } = settings.appearance.announcement
  const messages = items.map((i) => tr(i, locale)).filter(Boolean)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (messages.length < 2) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    const id = setInterval(() => setIndex((i) => (i + 1) % messages.length), 4500)
    return () => clearInterval(id)
  }, [messages.length])

  if (!enabled || messages.length === 0) return null

  return (
    <div className="bg-navy text-white">
      <div className="container-page flex h-9 items-center justify-center overflow-hidden text-center text-xs font-medium sm:text-[0.8rem]">
        <p key={index} aria-live="polite" className="animate-fade-up truncate">
          <span className="bg-cyan me-2 inline-block size-1.5 rounded-full align-middle" aria-hidden />
          {messages[index % messages.length]}
        </p>
      </div>
    </div>
  )
}
