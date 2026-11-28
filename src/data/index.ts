import { isDemoMode } from '@/config/env'
import type { AdminRepository, StorefrontRepository } from './repository'

interface Backend {
  storefront: StorefrontRepository
  admin: AdminRepository
}

let backend: Promise<Backend> | null = null

/**
 * Lazily loads the active backend. Each implementation lives in its own
 * chunk, so production visitors never download the demo dataset.
 */
function loadBackend(): Promise<Backend> {
  backend ??= isDemoMode
    ? import('./demo/demo-repository').then((m) => ({ storefront: m.demoStorefront, admin: m.demoAdmin }))
    : import('./supabase/supabase-repository').then((m) => ({
        storefront: m.supabaseStorefront,
        admin: m.supabaseAdmin,
      }))
  return backend
}

export const getStorefront = async () => (await loadBackend()).storefront
export const getAdmin = async () => (await loadBackend()).admin

export * from './repository'
