import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { getAdmin, type AdminRepository, type AdminSession } from '@/data'
import { PUBLIC_QUERY_ROOTS } from '@/hooks/queries'

/* ───────────── Session ───────────── */

interface AdminContextValue {
  session: AdminSession | null
  loading: boolean
  isSuperAdmin: boolean
}

const AdminContext = createContext<AdminContextValue>({ session: null, loading: true, isSuperAdmin: false })

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: ['admin', 'session'],
    queryFn: async () => (await getAdmin()).getSession(),
    staleTime: 60_000,
    retry: false,
  })

  useEffect(() => {
    let unsub: (() => void) | undefined
    void getAdmin().then((a) => {
      unsub = a.onAuthChange(() => void qc.invalidateQueries({ queryKey: ['admin', 'session'] }))
    })
    return () => unsub?.()
  }, [qc])

  const session = query.data ?? null
  return (
    <AdminContext.Provider
      value={{ session, loading: query.isLoading, isSuperAdmin: session?.role === 'super_admin' }}
    >
      {children}
    </AdminContext.Provider>
  )
}

export const useAdminSession = () => useContext(AdminContext)

/* ───────────── Data helpers ───────────── */

/** Admin query: `fn` receives the active admin repository. */
export function useAdminQuery<T>(
  key: QueryKey,
  fn: (repo: AdminRepository) => Promise<T>,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: ['admin', ...key],
    queryFn: async () => fn(await getAdmin()),
    staleTime: 15_000,
    ...options,
  })
}

/**
 * Admin mutation with toasts. On success it invalidates the admin caches and
 * every public storefront cache, so changes appear on the site immediately.
 */
export function useAdminMutation<V, R = void>(
  fn: (repo: AdminRepository, vars: V) => Promise<R>,
  opts: { success?: string | false; onSuccess?: (r: R) => void } = {},
) {
  const qc = useQueryClient()
  const { t } = useTranslation('admin')
  return useMutation({
    mutationFn: async (vars: V) => fn(await getAdmin(), vars),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ['admin'] })
      PUBLIC_QUERY_ROOTS.forEach((root) => void qc.invalidateQueries({ queryKey: [root] }))
      if (opts.success !== false) toast.success(opts.success ?? t('toast.saved'))
      opts.onSuccess?.(r)
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : ''
      if (msg === 'forbidden') toast.error(t('toast.forbidden'))
      else if (msg === 'insufficient_stock') toast.error(t('orders.insufficientStock'))
      else if (msg === 'invalid_transition') toast.error(t('orders.invalidTransition'))
      else if (msg === 'in_use') toast.error(t('media.deleteInUse'))
      else if (msg === 'cannot_demote_self') toast.error(t('users.cannotDemoteSelf'))
      else toast.error(msg && msg.length < 160 ? `${t('toast.error')} : ${msg}` : t('toast.error'))
    },
  })
}
