export const INSTALLATION_PATH = '/services/installation'

export const INSTALLATION_ANCHORS = {
  cameras: 'installation-cameras-surveillance',
  alarms: 'installation-systeme-alarme',
  electrical: 'services-electricite',
} as const

export function isCatalogueRoute(pathname: string): boolean {
  return (
    ['/boutique', '/nouveautes', '/recherche'].includes(pathname) ||
    pathname.startsWith('/categorie/') ||
    pathname.startsWith('/produit/')
  )
}

export function isServicesRoute(pathname: string): boolean {
  return pathname.startsWith('/services/') || pathname === '/devis'
}
