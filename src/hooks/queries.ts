import { keepPreviousData, onlineManager, useMutation, useQuery } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { DEFAULT_SETTINGS } from '@/config/default-settings'
import { getStorefront } from '@/data'
import type { CheckoutInput, ContentPageSlug, ProductQuery, ServiceRequestInput } from '@/types/domain'

/**
 * TanStack Query hooks for the storefront. Query keys are centralised in
 * `qk` so the admin can invalidate public caches after saving.
 */
export const qk = {
  settings: ['settings'] as const,
  categories: ['categories'] as const,
  brands: ['brands'] as const,
  products: (q: ProductQuery) => ['products', q] as const,
  facets: (q: ProductQuery) => ['facets', q] as const,
  product: (slug: string) => ['product', slug] as const,
  productsByIds: (ids: string[]) => ['products-by-ids', [...ids].sort()] as const,
  suggestions: (term: string) => ['suggestions', term] as const,
  banners: ['banners'] as const,
  homeSections: ['home-sections'] as const,
  services: ['services'] as const,
  page: (slug: string) => ['page', slug] as const,
  zones: ['delivery-zones'] as const,
  paymentMethods: ['payment-methods'] as const,
}

/** Keys whose data is public and must refresh when the admin saves changes. */
export const PUBLIC_QUERY_ROOTS = [
  'settings',
  'categories',
  'brands',
  'products',
  'facets',
  'product',
  'products-by-ids',
  'suggestions',
  'banners',
  'home-sections',
  'services',
  'page',
  'delivery-zones',
  'payment-methods',
]

export function useSettings() {
  return useQuery({
    queryKey: qk.settings,
    queryFn: async () => (await getStorefront()).getSettings(),
    // Defaults are the official business information: render instantly, then refresh.
    placeholderData: DEFAULT_SETTINGS,
    staleTime: 5 * 60_000,
  })
}

/** Settings value that is always defined (falls back to defaults). */
export function useSiteSettings() {
  return useSettings().data ?? DEFAULT_SETTINGS
}

export const useCategories = () =>
  useQuery({
    queryKey: qk.categories,
    queryFn: async () => (await getStorefront()).listCategories(),
    staleTime: 5 * 60_000,
  })

export const useBrands = () =>
  useQuery({
    queryKey: qk.brands,
    queryFn: async () => (await getStorefront()).listBrands(),
    staleTime: 5 * 60_000,
  })

export const useProducts = (q: ProductQuery, enabled = true) =>
  useQuery({
    queryKey: qk.products(q),
    queryFn: async () => (await getStorefront()).listProducts(q),
    placeholderData: q.search ? undefined : keepPreviousData,
    ...(q.search && { staleTime: 15_000, refetchOnWindowFocus: true, refetchOnReconnect: 'always' }),
    enabled,
  })

export const useFacets = (q: ProductQuery) =>
  useQuery({
    queryKey: qk.facets(q),
    queryFn: async () => (await getStorefront()).getFacets(q),
    placeholderData: keepPreviousData,
  })

export const useProduct = (slug: string) =>
  useQuery({
    queryKey: qk.product(slug),
    queryFn: async () => (await getStorefront()).getProductBySlug(slug),
  })

export const useProductsByIds = (ids: string[]) =>
  useQuery({
    queryKey: qk.productsByIds(ids),
    queryFn: async () => (await getStorefront()).getProductsByIds(ids),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  })

export const useSuggestions = (term: string, enabled: boolean) =>
  useQuery({
    queryKey: qk.suggestions(term),
    queryFn: async () => (await getStorefront()).searchSuggestions(term),
    enabled: enabled && term.trim().length >= 2,
    staleTime: 15_000,
    retry: 1,
    refetchOnReconnect: 'always',
  })

const subscribeToConnection = (listener: () => void) => onlineManager.subscribe(listener)
const isOnline = () => onlineManager.isOnline()
export const useOnline = () => useSyncExternalStore(subscribeToConnection, isOnline, () => true)

export const useBanners = () =>
  useQuery({
    queryKey: qk.banners,
    queryFn: async () => (await getStorefront()).listBanners(),
    staleTime: 5 * 60_000,
  })

export const useHomeSections = () =>
  useQuery({
    queryKey: qk.homeSections,
    queryFn: async () => (await getStorefront()).listHomeSections(),
    staleTime: 5 * 60_000,
  })

export const useServices = () =>
  useQuery({
    queryKey: qk.services,
    queryFn: async () => (await getStorefront()).listServices(),
    staleTime: 5 * 60_000,
  })

export const usePage = (slug: ContentPageSlug) =>
  useQuery({
    queryKey: qk.page(slug),
    queryFn: async () => (await getStorefront()).getPage(slug),
    staleTime: 5 * 60_000,
  })

export const useDeliveryZones = () =>
  useQuery({
    queryKey: qk.zones,
    queryFn: async () => (await getStorefront()).listDeliveryZones(),
    staleTime: 5 * 60_000,
  })

export const usePaymentMethods = () =>
  useQuery({
    queryKey: qk.paymentMethods,
    queryFn: async () => (await getStorefront()).listPaymentMethods(),
    staleTime: 5 * 60_000,
  })

export const useCreateOrder = () =>
  useMutation({ mutationFn: async (input: CheckoutInput) => (await getStorefront()).createOrder(input) })

export const useCreateServiceRequest = () =>
  useMutation({
    mutationFn: async (input: ServiceRequestInput) => (await getStorefront()).createServiceRequest(input),
  })
