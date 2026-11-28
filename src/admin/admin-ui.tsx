import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ImagePlusIcon,
  LibraryIcon,
  SearchIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ProductImage } from '@/components/product/product-image'
import { Button, type ButtonProps } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/controls'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/feedback'
import { Input, Label, Textarea } from '@/components/ui/input'
import { optimizeImage, validateImage } from '@/lib/image'
import { cn } from '@/lib/utils'
import type { LocalizedText, MediaAsset, ProductImage as Img } from '@/types/domain'
import { useAdminMutation, useAdminQuery } from './use-admin'

export function AdminPage({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="text-muted-foreground mt-1 text-sm">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  )
}

export function Panel({
  title,
  description,
  children,
  className,
  actions,
}: {
  title?: string
  description?: string
  children: ReactNode
  className?: string
  actions?: ReactNode
}) {
  return (
    <Card className={cn('p-5 sm:p-6', className)}>
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-bold">{title}</h2>}
            {description && <p className="text-muted-foreground mt-1 text-sm">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </Card>
  )
}

/** Side-by-side French (required) / Arabic (optional, RTL) inputs. */
export function LocalizedField({
  label,
  value,
  onChange,
  multiline,
  rows = 3,
  maxLength,
  required = true,
  hint,
}: {
  label: string
  value: LocalizedText | null | undefined
  onChange: (v: LocalizedText) => void
  multiline?: boolean
  rows?: number
  maxLength?: number
  required?: boolean
  hint?: string
}) {
  const { t } = useTranslation('admin')
  const id = useId()
  const v = value ?? { fr: '', ar: '' }
  const Comp = multiline ? Textarea : Input
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="relative">
          <Label htmlFor={`${id}-fr`} className="sr-only">
            {label} — {t('common.french')}
          </Label>
          <Comp
            id={`${id}-fr`}
            dir="ltr"
            lang="fr"
            value={v.fr}
            maxLength={maxLength}
            required={required}
            rows={multiline ? rows : undefined}
            onChange={(e) => onChange({ ...v, fr: e.target.value })}
            className="pe-10"
          />
          <span className="bg-muted text-muted-foreground pointer-events-none absolute end-2.5 top-2.5 rounded px-1.5 py-0.5 text-[0.6rem] font-bold">
            FR
          </span>
        </div>
        <div className="relative">
          <Label htmlFor={`${id}-ar`} className="sr-only">
            {label} — {t('common.arabic')}
          </Label>
          <Comp
            id={`${id}-ar`}
            dir="rtl"
            lang="ar"
            value={v.ar ?? ''}
            maxLength={maxLength}
            rows={multiline ? rows : undefined}
            onChange={(e) => onChange({ ...v, ar: e.target.value })}
            placeholder={t('common.arabicHint')}
            className="font-arabic ps-10"
          />
          <span className="bg-muted text-muted-foreground pointer-events-none absolute start-2.5 top-2.5 rounded px-1.5 py-0.5 text-[0.6rem] font-bold">
            AR
          </span>
        </div>
      </div>
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  )
}

export function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <Label htmlFor={id} className="grid gap-1 leading-snug">
        <span>{label}</span>
        {description && <span className="text-muted-foreground text-xs font-normal">{description}</span>}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  )
}

export function ConfirmButton({
  onConfirm,
  title,
  description,
  confirmLabel,
  children,
  variant = 'destructive',
  ...btn
}: { onConfirm: () => void; title?: string; description: string; confirmLabel?: string } & ButtonProps) {
  const { t } = useTranslation('admin')
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        variant={variant === 'destructive' ? 'ghost' : variant}
        {...btn}
        onClick={() => setOpen(true)}
        className={cn(variant === 'destructive' && 'text-destructive hover:bg-destructive/10', btn.className)}
      >
        {children}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title ?? t('confirm.title')}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('actions.cancel')}
            </Button>
            <Button
              variant={variant === 'destructive' ? 'destructive' : 'primary'}
              onClick={() => {
                setOpen(false)
                onConfirm()
              }}
            >
              {confirmLabel ?? t('actions.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function AdminSearch({
  value,
  onChange,
  className,
}: {
  value: string
  onChange: (v: string) => void
  className?: string
}) {
  const { t } = useTranslation('admin')
  return (
    <div className={cn('relative', className)}>
      <SearchIcon className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('actions.search')}
        aria-label={t('actions.search')}
        className="h-10 ps-9"
      />
    </div>
  )
}

export function Pager({
  page,
  pageCount,
  onChange,
}: {
  page: number
  pageCount: number
  onChange: (p: number) => void
}) {
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  if (pageCount <= 1) return null
  return (
    <div className="flex items-center justify-end gap-2 pt-4">
      <Button
        variant="outline"
        size="icon-sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label={tc('common.previous')}
      >
        <ChevronLeftIcon className="size-4 rtl:rotate-180" />
      </Button>
      <span className="text-sm tabular-nums">{t('common.page', { page, count: pageCount })}</span>
      <Button
        variant="outline"
        size="icon-sm"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
        aria-label={tc('common.next')}
      >
        <ChevronRightIcon className="size-4 rtl:rotate-180" />
      </Button>
    </div>
  )
}

export function MoveButtons({
  onUp,
  onDown,
  first,
  last,
}: {
  onUp: () => void
  onDown: () => void
  first: boolean
  last: boolean
}) {
  const { t } = useTranslation('admin')
  return (
    <span className="inline-flex">
      <Button variant="ghost" size="icon-sm" onClick={onUp} disabled={first} aria-label={t('actions.moveUp')}>
        <ArrowUpIcon className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onDown}
        disabled={last}
        aria-label={t('actions.moveDown')}
      >
        <ArrowDownIcon className="size-4" />
      </Button>
    </span>
  )
}

export function moveItem<T>(list: T[], index: number, delta: number): T[] {
  const next = [...list]
  const target = index + delta
  if (target < 0 || target >= next.length) return list
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item as T)
  return next
}

/* ───────────── Media upload & picker ───────────── */

export function useUploader(folder: string) {
  const { t } = useTranslation('admin')
  const upload = useAdminMutation(
    async (repo, file: File) => {
      const invalid = validateImage(file)
      if (invalid) throw new Error(invalid === 'type' ? t('media.invalidType') : t('media.tooLarge'))
      const img = await optimizeImage(file).catch((e: Error) => {
        throw new Error(e.message === 'size' ? t('media.tooLarge') : t('toast.uploadError'))
      })
      return repo.uploadMedia(
        img.blob,
        folder,
        img.fileName,
        img.width ? { width: img.width, height: img.height } : null,
      )
    },
    { success: false },
  )
  return upload
}

function MediaPicker({
  open,
  onOpenChange,
  onPick,
  folder,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  onPick: (a: MediaAsset) => void
  folder: string
}) {
  const { t } = useTranslation('admin')
  const { data, isLoading } = useAdminQuery(['media', folder], (r) => r.listMedia(folder), { enabled: open })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('media.pick')}</DialogTitle>
          <DialogDescription>{t(`media.folders.${folder as 'misc'}`)}</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <Spinner className="mx-auto my-10" />
        ) : !data?.length ? (
          <p className="text-muted-foreground py-10 text-center text-sm">{t('media.empty')}</p>
        ) : (
          <div className="grid max-h-[60vh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
            {data.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onPick(m)
                  onOpenChange(false)
                }}
                className="bg-muted/40 hover:ring-primary aspect-square overflow-hidden rounded-xl border transition hover:ring-2"
              >
                <img src={m.url} alt={m.fileName} loading="lazy" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Single image field (logo, category image, banner…). */
export function ImageField({
  label,
  value,
  onChange,
  folder,
}: {
  label: string
  value: string | null
  onChange: (url: string | null) => void
  folder: string
}) {
  const { t } = useTranslation('admin')
  const input = useRef<HTMLInputElement>(null)
  const [picker, setPicker] = useState(false)
  const upload = useUploader(folder)
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-3">
        <div className="bg-muted/40 grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border">
          {upload.isPending ? (
            <Spinner />
          ) : value ? (
            <ProductImage src={value} alt="" />
          ) : (
            <ImagePlusIcon className="text-muted-foreground size-6" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => input.current?.click()}
            disabled={upload.isPending}
          >
            <UploadIcon /> {value ? t('actions.replace') : t('actions.upload')}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setPicker(true)}>
            <LibraryIcon /> {t('media.pick')}
          </Button>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={() => onChange(null)}
            >
              <XIcon /> {t('upload.remove')}
            </Button>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) upload.mutate(file, { onSuccess: (a) => onChange(a.url) })
        }}
      />
      <MediaPicker open={picker} onOpenChange={setPicker} folder={folder} onPick={(a) => onChange(a.url)} />
    </div>
  )
}

/** Multiple product images: upload several, reorder, edit alt text, remove. */
export function ImagesField({ images, onChange }: { images: Img[]; onChange: (imgs: Img[]) => void }) {
  const { t } = useTranslation('admin')
  const input = useRef<HTMLInputElement>(null)
  const [picker, setPicker] = useState(false)
  const upload = useUploader('products')
  const add = (url: string) =>
    onChange([...images, { id: crypto.randomUUID(), url, alt: null, sortOrder: images.length }])

  const onFiles = async (files: FileList) => {
    const uploaded: string[] = []
    for (const file of Array.from(files).slice(0, 10)) {
      try {
        uploaded.push((await upload.mutateAsync(file)).url)
      } catch {
        /* error toast already shown by useAdminMutation */
      }
    }
    // Single update with every uploaded image (avoids stale-closure overwrites).
    if (uploaded.length) {
      onChange([
        ...images,
        ...uploaded.map((url, i) => ({
          id: crypto.randomUUID(),
          url,
          alt: null,
          sortOrder: images.length + i,
        })),
      ])
    }
  }
  const reorder = (list: Img[]) => onChange(list.map((img, i) => ({ ...img, sortOrder: i })))

  return (
    <div className="grid gap-3">
      <p className="text-muted-foreground text-xs">{t('products.imagesHint')}</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((img, i) => (
          <li
            key={img.id}
            className={cn('bg-card rounded-xl border p-2.5', i === 0 && 'ring-primary/40 ring-2')}
          >
            <div className="bg-muted/40 aspect-[4/3] overflow-hidden rounded-lg">
              <ProductImage src={img.url} alt="" />
            </div>
            <Input
              className="mt-2 h-9 text-xs"
              placeholder={t('products.altText')}
              value={img.alt?.fr ?? ''}
              onChange={(e) =>
                reorder(
                  images.map((x) =>
                    x.id === img.id ? { ...x, alt: { fr: e.target.value, ar: x.alt?.ar ?? null } } : x,
                  ),
                )
              }
              aria-label={t('products.altText')}
            />
            <div className="mt-1.5 flex items-center justify-between">
              <MoveButtons
                first={i === 0}
                last={i === images.length - 1}
                onUp={() => reorder(moveItem(images, i, -1))}
                onDown={() => reorder(moveItem(images, i, 1))}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-destructive"
                onClick={() => reorder(images.filter((x) => x.id !== img.id))}
                aria-label={t('actions.delete')}
              >
                <Trash2Icon className="size-4" />
              </Button>
            </div>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              void onFiles(e.dataTransfer.files)
            }}
            className="border-input text-muted-foreground hover:border-primary hover:text-primary grid h-full min-h-40 w-full place-items-center rounded-xl border-2 border-dashed p-4 text-center text-sm transition"
          >
            {upload.isPending ? (
              <Spinner />
            ) : (
              <span className="grid justify-items-center gap-2">
                <ImagePlusIcon className="size-7" />
                {t('media.dropHint')}
              </span>
            )}
          </button>
        </li>
      </ul>
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={() => setPicker(true)}>
          <LibraryIcon /> {t('media.pick')}
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void onFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <MediaPicker open={picker} onOpenChange={setPicker} folder="products" onPick={(a) => add(a.url)} />
    </div>
  )
}
