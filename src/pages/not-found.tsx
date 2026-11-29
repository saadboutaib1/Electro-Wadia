import { CompassIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { BrandLogo } from '@/components/brand/logo'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'

export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="container-page grid min-h-[60vh] place-items-center py-16 text-center">
      <Seo title={t('notFound.title')} noindex />
      <div>
        <BrandLogo compact alt="" className="mx-auto mb-5" />
        <div className="relative mx-auto mb-6 w-fit">
          <span className="from-primary to-cyan bg-gradient-to-br bg-clip-text text-8xl font-black tracking-tighter text-transparent sm:text-9xl">
            404
          </span>
          <CompassIcon className="text-warning absolute -end-6 -top-2 size-10 motion-safe:animate-[spin_6s_linear_infinite]" />
        </div>
        <h1 className="text-2xl font-extrabold">{t('notFound.title')}</h1>
        <p className="text-muted-foreground mx-auto mt-2 max-w-md">{t('notFound.text')}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button size="lg" asChild>
            <Link to="/">{t('notFound.cta')}</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to="/boutique">{t('notFound.shop')}</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
