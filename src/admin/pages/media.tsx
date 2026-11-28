import { CopyIcon, ImagesIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/controls'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { EmptyState, ErrorState, Skeleton, Spinner } from '@/components/ui/feedback'
import { useLocale } from '@/i18n'
import { formatBytes, formatDate } from '@/lib/format'
import type { MediaAsset } from '@/types/domain'
import { AdminPage, ConfirmButton, Panel, useUploader } from '../admin-ui'
import { useAdminMutation, useAdminQuery } from '../use-admin'

const FOLDERS = ['products', 'categories', 'brands', 'banners', 'branding', 'misc'] as const

export default function MediaPage() {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const [folder, setFolder] = useState<(typeof FOLDERS)[number]>('products')
  const [preview, setPreview] = useState<MediaAsset | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const { data, isLoading, isError, refetch } = useAdminQuery(['media', folder], (r) => r.listMedia(folder))
  const { data: used } = useAdminQuery(['media-used'], (r) => r.listUsedMediaUrls())
  const upload = useUploader(folder)
  const remove = useAdminMutation((r, id: string) => r.deleteMedia(id), { success: t('toast.deleted') })

  const onFiles = async (files: FileList) => {
    for (const f of Array.from(files).slice(0, 20)) {
      try {
        await upload.mutateAsync(f)
      } catch {
        /* toast shown by the mutation */
      }
    }
    toast.success(t('toast.saved'))
  }

  const copy = (url: string) =>
    void navigator.clipboard.writeText(url).then(() => toast.success(t('toast.copied')))

  return (
    <AdminPage
      title={t('media.title')}
      subtitle={t('media.subtitle')}
      actions={
        <Button onClick={() => input.current?.click()} disabled={upload.isPending}>
          {upload.isPending ? <Spinner /> : <UploadIcon />} {t('actions.upload')}
        </Button>
      }
    >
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
      <Tabs value={folder} onValueChange={(v) => setFolder(v as typeof folder)}>
        <TabsList className="mb-4">
          {FOLDERS.map((f) => (
            <TabsTrigger key={f} value={f}>
              {t(`media.folders.${f}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Panel>
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            void onFiles(e.dataTransfer.files)
          }}
          className="border-input text-muted-foreground mb-5 rounded-xl border-2 border-dashed p-5 text-center text-sm"
        >
          {t('media.dropHint')}
        </div>
        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => (
              <Skeleton key={i} className="aspect-square" />
            ))}
          </div>
        ) : !data?.length ? (
          <EmptyState icon={ImagesIcon} title={t('media.empty')} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {data.map((m) => {
              const inUse = used?.has(m.url) ?? true
              return (
                <li key={m.id} className="group bg-card overflow-hidden rounded-xl border">
                  <button
                    type="button"
                    className="bg-muted/40 block aspect-square w-full"
                    onClick={() => setPreview(m)}
                    aria-label={m.fileName}
                  >
                    <img
                      src={m.url}
                      alt={m.fileName}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </button>
                  <div className="p-2">
                    <p className="truncate text-xs font-medium">{m.fileName}</p>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <Badge variant={inUse ? 'success' : 'muted'} className="text-[0.6rem]">
                        {inUse ? t('media.inUse') : t('media.unused')}
                      </Badge>
                      <span className="flex">
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => copy(m.url)}
                          aria-label={t('media.copyUrl')}
                        >
                          <CopyIcon className="size-3.5" />
                        </Button>
                        {!inUse && (
                          <ConfirmButton
                            size="icon-sm"
                            description={t('confirm.delete', { name: m.fileName })}
                            onConfirm={() => remove.mutate(m.id)}
                            aria-label={t('actions.delete')}
                          >
                            <Trash2Icon className="size-3.5" />
                          </ConfirmButton>
                        )}
                      </span>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{preview?.fileName}</DialogTitle>
          <DialogDescription>
            {preview &&
              `${formatBytes(preview.sizeBytes)} · ${preview.width ?? '?'}×${preview.height ?? '?'} · ${formatDate(preview.createdAt, locale)}`}
          </DialogDescription>
          {preview && (
            <img
              src={preview.url}
              alt={preview.fileName}
              className="bg-muted/40 max-h-[65vh] w-full rounded-xl object-contain"
            />
          )}
          {preview && (
            <Button variant="outline" onClick={() => copy(preview.url)}>
              <CopyIcon /> {t('media.copyUrl')}
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </AdminPage>
  )
}
