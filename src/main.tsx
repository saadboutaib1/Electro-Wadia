import '@fontsource-variable/inter'
import '@fontsource-variable/cairo'
import './styles/index.css'
import './i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { AppProviders, ErrorBoundary } from '@/app/providers'
import { router } from '@/app/router'
import { registerServiceWorker } from '@/features/pwa/register-sw'

// Prerendered metadata (scripts/postbuild.mjs) serves crawlers without JS; once the
// app runs, React renders the live tags, so drop the static copies to avoid duplicates.
document.querySelectorAll('[data-prerender]').forEach((el) => el.remove())

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <ErrorBoundary>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </ErrorBoundary>
  </StrictMode>,
)

registerServiceWorker()
