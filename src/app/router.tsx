import { lazy } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { SiteLayout } from '@/components/layout/site-layout'

/** Every page is lazy-loaded: each route is its own JS chunk. */
const Home = lazy(() => import('@/pages/home'))
const Catalog = lazy(() => import('@/pages/catalog'))
const ProductPage = lazy(() => import('@/pages/product'))
const CartPage = lazy(() => import('@/pages/cart'))
const Checkout = lazy(() => import('@/pages/checkout'))
const OrderConfirmation = lazy(() => import('@/pages/order-confirmation'))
const Favorites = lazy(() => import('@/pages/favorites'))
const Compare = lazy(() => import('@/pages/compare'))
const Services = lazy(() => import('@/pages/services'))
const Quote = lazy(() => import('@/pages/quote'))
const Contact = lazy(() => import('@/pages/contact'))
const ContentPage = lazy(() => import('@/pages/content-page'))
const NotFound = lazy(() => import('@/pages/not-found'))
const Offline = lazy(() => import('@/pages/offline'))

/** Public routes — also used by scripts/postbuild.mjs for the sitemap & prerendered metadata. */
export const storefrontRoutes: RouteObject[] = [
  { index: true, element: <Home /> },
  { path: 'boutique', element: <Catalog mode="shop" /> },
  { path: 'categorie/:slug', element: <Catalog mode="category" /> },
  { path: 'recherche', element: <Catalog mode="search" /> },
  { path: 'promotions', element: <Catalog mode="promotions" /> },
  { path: 'nouveautes', element: <Catalog mode="new" /> },
  { path: 'produit/:slug', element: <ProductPage /> },
  { path: 'panier', element: <CartPage /> },
  { path: 'commande', element: <Checkout /> },
  { path: 'commande/confirmation', element: <OrderConfirmation /> },
  { path: 'favoris', element: <Favorites /> },
  { path: 'comparateur', element: <Compare /> },
  { path: 'services/reparation', element: <Services kind="repair" /> },
  { path: 'services/installation', element: <Services kind="installation" /> },
  { path: 'devis', element: <Quote /> },
  { path: 'contact', element: <Contact /> },
  { path: 'a-propos', element: <ContentPage slug="about" /> },
  { path: 'faq', element: <ContentPage slug="faq" /> },
  { path: 'livraison', element: <ContentPage slug="delivery" /> },
  { path: 'confidentialite', element: <ContentPage slug="privacy" /> },
  { path: 'conditions-generales', element: <ContentPage slug="terms" /> },
  { path: 'retours-garantie', element: <ContentPage slug="returns" /> },
  { path: 'hors-ligne', element: <Offline /> },
  { path: '*', element: <NotFound /> },
]

export const router = createBrowserRouter([
  { path: '/', element: <SiteLayout />, children: storefrontRoutes },
  {
    path: '/admin/*',
    lazy: async () => {
      const { AdminApp } = await import('@/admin/admin-app')
      return { Component: AdminApp }
    },
  },
])
