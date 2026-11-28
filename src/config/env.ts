/**
 * Runtime configuration from Vite env variables (see `.env.example`).
 * Only public values belong here — everything prefixed VITE_ ships to the browser.
 */
const url = import.meta.env.VITE_SUPABASE_URL?.trim() || ''
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || ''
const requested = import.meta.env.VITE_DATA_MODE?.trim()

export type DataMode = 'demo' | 'supabase'

function resolveMode(): DataMode {
  if (requested === 'demo') return 'demo'
  if (requested === 'supabase') {
    if (!url || !anonKey) {
      console.error(
        '[config] VITE_DATA_MODE=supabase but VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing. Falling back to demo mode.',
      )
      return 'demo'
    }
    return 'supabase'
  }
  return url && anonKey ? 'supabase' : 'demo'
}

export const env = {
  dataMode: resolveMode(),
  supabaseUrl: url,
  supabaseAnonKey: anonKey,
  siteUrl: (
    import.meta.env.VITE_SITE_URL?.trim() || (typeof window !== 'undefined' ? window.location.origin : '')
  ).replace(/\/$/, ''),
  isProd: import.meta.env.PROD,
}

export const isDemoMode = env.dataMode === 'demo'
