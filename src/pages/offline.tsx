import { WifiOffIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { BrandLogo } from '@/components/brand/logo'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/feedback'

export default function OfflinePage() {
  const { t } = useTranslation()
  return (
    <div className="container-page py-16">
      <Seo title={t('offline.title')} noindex />
      <BrandLogo compact className="mx-auto size-14" />
      <EmptyState
        icon={WifiOffIcon}
        tone="muted"
        title={t('offline.title')}
        text={t('offline.text')}
        action={<Button onClick={() => window.location.reload()}>{t('common.retry')}</Button>}
      />
    </div>
  )
}
