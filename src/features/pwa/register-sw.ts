import { toast } from 'sonner'
import i18n from '@/i18n'

/**
 * Registers the lightweight service worker (public/sw.js) in production and
 * shows an "update available" toast when a new version is waiting.
 * The worker never caches /admin pages or API (Supabase) responses.
 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
      // Reload only when the visitor accepted an update — NOT when the very first
      // worker claims the page (that would force a second full load on first visit).
      let userAcceptedUpdate = false

      const promptUpdate = (worker: ServiceWorker) => {
        toast(i18n.t('pwa.updateAvailable'), {
          duration: Infinity,
          action: {
            label: i18n.t('pwa.update'),
            onClick: () => {
              userAcceptedUpdate = true
              worker.postMessage({ type: 'SKIP_WAITING' })
            },
          },
        })
      }

      if (reg.waiting && navigator.serviceWorker.controller) promptUpdate(reg.waiting)
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) promptUpdate(installing)
        })
      })

      let reloaded = false
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloaded || !userAcceptedUpdate) return
        reloaded = true
        window.location.reload()
      })

      // Check for updates hourly while the app stays open.
      setInterval(() => void reg.update(), 60 * 60_000)
    } catch (err) {
      console.warn('[pwa] Service worker registration failed', err)
    }
  })
}
