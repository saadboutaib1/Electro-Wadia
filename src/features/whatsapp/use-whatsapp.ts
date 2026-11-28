import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useSiteSettings } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { buildContactMessage, buildWhatsAppUrl, contactPhone, orderPhone } from '@/lib/whatsapp'

/**
 * Opens a wa.me link. We never claim the message was sent: WhatsApp opens with
 * a pre-filled message and the customer must press "Send" themselves.
 * After an async step (e.g. saving the order), popup blockers may refuse
 * window.open — we then navigate in the same tab, which opens the app on mobile.
 */
export function openWhatsAppUrl(url: string) {
  // Note: passing 'noopener' makes window.open() always return null (per spec),
  // which would make a blocked popup indistinguishable from success. We open
  // normally, then sever the opener reference ourselves.
  const win = window.open(url, '_blank')
  if (win) win.opener = null
  else window.location.assign(url)
}

export function useWhatsApp() {
  const { t } = useTranslation()
  const settings = useSiteSettings()
  const locale = useLocale()
  const wa = settings.whatsapp
  const orderNumber = orderPhone(settings)?.number ?? null
  const contactNumber = contactPhone(settings)?.number ?? null

  const open = useCallback(
    (url: string) => {
      openWhatsAppUrl(url)
      toast.info(t('whatsapp.openNotice'))
    },
    [t],
  )

  return {
    settings,
    locale,
    orderNumber,
    contactNumber,
    canOrderProduct: wa.orderingEnabled && wa.productOrderEnabled && !!orderNumber,
    canOrderCart: wa.orderingEnabled && wa.cartOrderEnabled && !!orderNumber,
    canRequestService: wa.serviceRequestsEnabled && !!contactNumber,
    showFloating: wa.floatingButton && !!contactNumber,
    contactUrl: contactNumber ? buildWhatsAppUrl(contactNumber, buildContactMessage(settings, locale)) : null,
    orderUrl: (message: string) => (orderNumber ? buildWhatsAppUrl(orderNumber, message) : null),
    serviceUrl: (message: string) => (contactNumber ? buildWhatsAppUrl(contactNumber, message) : null),
    open,
  }
}
