/**
 * Client-side image validation & optimisation before upload.
 * Images are resized (max 1600 px) and re-encoded to WebP to save bandwidth
 * and Supabase Storage quota. The bucket also enforces size/MIME server-side.
 */
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

export type ImageValidationError = 'type' | 'size'

export function validateImage(file: File): ImageValidationError | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'type'
  if (file.size > MAX_UPLOAD_BYTES * 2) return 'size' // pre-optimisation tolerance
  return null
}

export interface OptimizedImage {
  blob: Blob
  width: number
  height: number
  fileName: string
}

export async function optimizeImage(file: File, maxSize = 1600, quality = 0.82): Promise<OptimizedImage> {
  // Animated GIFs are kept as-is (canvas would drop the animation).
  if (file.type === 'image/gif') {
    if (file.size > MAX_UPLOAD_BYTES) throw new Error('size')
    return { blob: file, width: 0, height: 0, fileName: file.name }
  }
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/webp', quality),
  )
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error('size')
  const base = file.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'image'
  return {
    blob: blob.type === 'image/webp' ? blob : new Blob([blob], { type: blob.type }),
    width,
    height,
    fileName: `${base}.webp`,
  }
}
