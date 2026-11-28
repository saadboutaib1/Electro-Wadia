import { ChevronLeftIcon, ChevronRightIcon, ZoomInIcon } from 'lucide-react'
import { useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { cn } from '@/lib/utils'
import type { ProductImage as Img } from '@/types/domain'
import { ProductImage } from './product-image'

/** Gallery: main image with hover zoom (desktop), thumbnails, swipe-friendly arrows and a lightbox. */
export function ProductGallery({ images, name }: { images: Img[]; name: string }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const [lightbox, setLightbox] = useState(false)
  const list = images.length ? images : [{ id: 'none', url: '', alt: null, sortOrder: 0 }]
  const current = list[index] ?? list[0]
  const go = (d: number) => setIndex((i) => (i + d + list.length) % list.length)
  const alt = (img: Img | undefined) => tr(img?.alt, locale) || name

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
  }

  return (
    <div className="flex flex-col gap-3" aria-label={t('product.gallery')}>
      <div
        className="group border-border/70 bg-card relative aspect-square overflow-hidden rounded-3xl border sm:aspect-[4/3.4]"
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(null)}
      >
        <button
          type="button"
          className="h-full w-full cursor-zoom-in"
          onClick={() => setLightbox(true)}
          aria-label={t('product.zoom')}
        >
          <div
            className="h-full w-full transition-transform duration-200 ease-out"
            style={zoom ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          >
            <ProductImage
              src={current?.url}
              alt={alt(current)}
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
            />
          </div>
        </button>
        <span className="bg-card/90 text-muted-foreground pointer-events-none absolute end-3 bottom-3 grid size-9 place-items-center rounded-full shadow-sm">
          <ZoomInIcon className="size-4" />
        </span>
        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t('common.previous')}
              className="bg-card/90 absolute start-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full shadow-md transition hover:scale-105"
            >
              <ChevronLeftIcon className="size-5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t('common.next')}
              className="bg-card/90 absolute end-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full shadow-md transition hover:scale-105"
            >
              <ChevronRightIcon className="size-5 rtl:rotate-180" />
            </button>
          </>
        )}
      </div>
      {list.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto" role="tablist">
          {list.map((img, i) => (
            <button
              key={img.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={t('product.imageOf', { index: i + 1, count: list.length })}
              onClick={() => setIndex(i)}
              className={cn(
                'bg-card size-20 shrink-0 overflow-hidden rounded-xl border-2 transition',
                i === index ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100',
              )}
            >
              <ProductImage src={img.url} alt="" sizes="80px" />
            </button>
          ))}
        </div>
      )}
      <Dialog open={lightbox} onOpenChange={setLightbox}>
        <DialogContent className="max-w-4xl p-3 sm:p-4">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">
            {t('product.imageOf', { index: index + 1, count: list.length })}
          </DialogDescription>
          <div className="bg-card aspect-[4/3] overflow-hidden rounded-2xl">
            <ProductImage src={current?.url} alt={alt(current)} sizes="100vw" />
          </div>
          {list.length > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => go(-1)}
                className="hover:bg-muted rounded-full p-2"
                aria-label={t('common.previous')}
              >
                <ChevronLeftIcon className="rtl:rotate-180" />
              </button>
              <span className="text-sm tabular-nums">
                {index + 1} / {list.length}
              </span>
              <button
                type="button"
                onClick={() => go(1)}
                className="hover:bg-muted rounded-full p-2"
                aria-label={t('common.next')}
              >
                <ChevronRightIcon className="rtl:rotate-180" />
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
