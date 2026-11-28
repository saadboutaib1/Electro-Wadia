import { ImageOffIcon } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { ProductArt } from './product-art'

interface Props {
  src: string | null | undefined
  alt: string
  className?: string
  /** Eager-load above-the-fold images (LCP). */
  priority?: boolean
  sizes?: string
}

/**
 * Product image with lazy loading, async decoding, fixed aspect ratio (no layout
 * shift) and graceful fallback. `art:` URLs render built-in vector illustrations.
 */
export function ProductImage({
  src,
  alt,
  className,
  priority = false,
  sizes = '(min-width: 1024px) 25vw, 50vw',
}: Props) {
  const [failed, setFailed] = useState(false)

  if (src?.startsWith('art:')) return <ProductArt src={src} label={alt} className={className} />

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn('bg-muted text-muted-foreground grid h-full w-full place-items-center', className)}
      >
        <ImageOffIcon className="size-8 opacity-50" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      onError={() => setFailed(true)}
      className={cn('h-full w-full object-contain', className)}
      width={800}
      height={600}
    />
  )
}
