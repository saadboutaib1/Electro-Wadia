import { EyeOffIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DynamicIcon, ICON_KEYS } from '@/components/brand/icon-registry'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PageLoader, Spinner } from '@/components/ui/feedback'
import { Field, Input, NativeSelect } from '@/components/ui/input'
import { safeHref } from '@/data/schemas'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { cn } from '@/lib/utils'
import type { Banner, HomeSection } from '@/types/domain'
import {
  AdminPage,
  ConfirmButton,
  ImageField,
  LocalizedField,
  MoveButtons,
  moveItem,
  Panel,
  ToggleRow,
} from '../admin-ui'
import { SaveBar, useSettingsDraft } from '../settings-draft'
import { useAdminMutation, useAdminQuery, useAdminSession } from '../use-admin'

const TONES: Banner['tone'][] = ['blue', 'navy', 'orange', 'purple', 'green']
const TONE_BG: Record<Banner['tone'], string> = {
  blue: 'bg-[#1d4ed8]',
  navy: 'bg-[#0b1f3a]',
  orange: 'bg-[#ea580c]',
  purple: 'bg-[#7c3aed]',
  green: 'bg-[#16a34a]',
}
const toLocal = (iso: string | null) => (iso ? iso.slice(0, 10) : '')
const fromLocal = (v: string, end = false) =>
  v ? new Date(`${v}T${end ? '23:59:59' : '00:00:00'}`).toISOString() : null

function BannerDialog({ value, onClose }: { value: Banner; onClose: () => void }) {
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  const [b, setB] = useState(value)
  const save = useAdminMutation((r, v: Banner) => r.saveBanner(v), { onSuccess: onClose })
  const set = <K extends keyof Banner>(k: K, v: Banner[K]) => setB((x) => ({ ...x, [k]: v }))
  const hrefOk = !b.ctaHref || safeHref.safeParse(b.ctaHref).success
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{b.id ? t('homepage.editBanner') : t('homepage.newBanner')}</DialogTitle>
          <DialogDescription className="sr-only">{t('homepage.banners')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <LocalizedField
            label={t('homepage.bannerTitle')}
            value={b.title}
            onChange={(v) => set('title', v)}
            maxLength={160}
          />
          <LocalizedField
            label={t('homepage.bannerSubtitle')}
            value={b.subtitle}
            onChange={(v) => set('subtitle', v)}
            maxLength={300}
            required={false}
          />
          <LocalizedField
            label={t('homepage.ctaLabel')}
            value={b.ctaLabel}
            onChange={(v) => set('ctaLabel', v)}
            maxLength={60}
            required={false}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t('homepage.ctaHref')}
              htmlFor="bhref"
              error={hrefOk ? undefined : tc('validation.url')}
            >
              <Input
                id="bhref"
                dir="ltr"
                value={b.ctaHref ?? ''}
                placeholder="/promotions"
                onChange={(e) => set('ctaHref', e.target.value || null)}
              />
            </Field>
            <Field label={t('homepage.placement')} htmlFor="bplace">
              <NativeSelect
                id="bplace"
                value={b.placement}
                onChange={(e) => set('placement', e.target.value as Banner['placement'])}
              >
                <option value="hero">{t('homepage.placements.hero')}</option>
                <option value="promo">{t('homepage.placements.promo')}</option>
              </NativeSelect>
            </Field>
            <Field label={t('homepage.startsAt')} htmlFor="bstart">
              <Input
                id="bstart"
                type="date"
                value={toLocal(b.startsAt)}
                onChange={(e) => set('startsAt', fromLocal(e.target.value))}
              />
            </Field>
            <Field label={t('homepage.endsAt')} htmlFor="bend">
              <Input
                id="bend"
                type="date"
                value={toLocal(b.endsAt)}
                onChange={(e) => set('endsAt', fromLocal(e.target.value, true))}
              />
            </Field>
          </div>
          <div>
            <span className="text-sm font-medium">{t('homepage.tone')}</span>
            <div className="mt-2 flex gap-2" role="radiogroup" aria-label={t('homepage.tone')}>
              {TONES.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  role="radio"
                  aria-checked={b.tone === tone}
                  aria-label={t(`homepage.tones.${tone}`)}
                  onClick={() => set('tone', tone)}
                  className={cn(
                    'ring-offset-card size-9 rounded-full ring-offset-2 transition',
                    TONE_BG[tone],
                    b.tone === tone && 'ring-primary ring-2',
                  )}
                />
              ))}
            </div>
          </div>
          <ImageField
            label={t('common.image')}
            value={b.imageUrl}
            onChange={(u) => set('imageUrl', u)}
            folder="banners"
          />
          <ToggleRow
            label={t('common.visible')}
            checked={b.isVisible}
            onChange={(v) => set('isVisible', v)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button disabled={!b.title.fr.trim() || !hrefOk || save.isPending} onClick={() => save.mutate(b)}>
            {save.isPending && <Spinner />} {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function BannersPanel() {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const { data } = useAdminQuery(['banners'], (r) => r.listAllBanners())
  const [editing, setEditing] = useState<Banner | null>(null)
  const remove = useAdminMutation((r, id: string) => r.deleteBanner(id), { success: t('toast.deleted') })
  const banners = data ?? []
  return (
    <Panel
      title={t('homepage.banners')}
      actions={
        <Button
          size="sm"
          onClick={() =>
            setEditing({
              id: '',
              title: { fr: '', ar: '' },
              subtitle: null,
              ctaLabel: null,
              ctaHref: '/boutique',
              imageUrl: null,
              tone: 'blue',
              placement: 'promo',
              isVisible: true,
              sortOrder: (banners.length + 1) * 10,
              startsAt: null,
              endsAt: null,
            })
          }
        >
          <PlusIcon /> {t('homepage.newBanner')}
        </Button>
      }
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {banners.map((b) => (
          <li
            key={b.id}
            className={cn('relative overflow-hidden rounded-xl p-4 text-white', TONE_BG[b.tone])}
          >
            {b.imageUrl && (
              <img
                src={b.imageUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover opacity-40"
              />
            )}
            <div className="relative">
              <div className="mb-2 flex gap-1.5">
                <Badge variant="outline" className="border-white/30 text-white">
                  {t(`homepage.placements.${b.placement}`)}
                </Badge>
                {!b.isVisible && (
                  <Badge variant="outline" className="border-white/30 text-white">
                    <EyeOffIcon /> {t('common.hidden')}
                  </Badge>
                )}
              </div>
              <p className="font-bold">{tr(b.title, locale)}</p>
              {b.subtitle && <p className="text-sm text-white/80">{tr(b.subtitle, locale)}</p>}
              <div className="mt-3 flex gap-1">
                <Button size="sm" variant="glass" onClick={() => setEditing(b)}>
                  <PencilIcon /> {t('actions.edit')}
                </Button>
                <ConfirmButton
                  size="sm"
                  className="text-white hover:bg-white/15"
                  description={t('confirm.delete', { name: tr(b.title, locale) })}
                  onConfirm={() => remove.mutate(b.id)}
                >
                  <Trash2Icon />
                </ConfirmButton>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {editing && <BannerDialog value={editing} onClose={() => setEditing(null)} />}
    </Panel>
  )
}

function SectionsPanel() {
  const { t } = useTranslation('admin')
  const { data } = useAdminQuery(['home-sections'], (r) => r.listAllHomeSections())
  const { data: categories } = useAdminQuery(['categories'], (r) => r.listAllCategories())
  const locale = useLocale()
  const [list, setList] = useState<HomeSection[]>([])
  useEffect(() => setList(data ?? []), [data])
  const save = useAdminMutation((r, v: HomeSection[]) =>
    r.saveHomeSections(v.map((s, i) => ({ ...s, sortOrder: (i + 1) * 10 }))),
  )
  const dirty = JSON.stringify(list) !== JSON.stringify(data ?? [])
  const patch = (key: string, p: Partial<HomeSection>) =>
    setList((l) => l.map((s) => (s.key === key ? { ...s, ...p } : s)))
  return (
    <Panel title={t('homepage.sections')} description={t('homepage.sectionsHint')}>
      <ul className="divide-y">
        {list.map((s, i) => (
          <li key={s.key} className="grid gap-3 py-3 lg:grid-cols-[1fr_1.5fr_auto] lg:items-center">
            <div className="flex items-center gap-3">
              <MoveButtons
                first={i === 0}
                last={i === list.length - 1}
                onUp={() => setList(moveItem(list, i, -1))}
                onDown={() => setList(moveItem(list, i, 1))}
              />
              <span className={cn('font-semibold', !s.isVisible && 'text-muted-foreground line-through')}>
                {t(`homepage.sectionKeys.${s.key}`)}
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                aria-label={t('homepage.sectionTitle')}
                placeholder={t('homepage.sectionTitle')}
                value={s.title?.fr ?? ''}
                onChange={(e) =>
                  patch(s.key, {
                    title: e.target.value ? { fr: e.target.value, ar: s.title?.ar ?? null } : null,
                  })
                }
                className="h-10"
              />
              {['gaming', 'laptops', 'accessories'].includes(s.key) ? (
                <NativeSelect
                  className="h-10"
                  aria-label={t('homepage.sectionCategory')}
                  value={s.categorySlug ?? ''}
                  onChange={(e) => patch(s.key, { categorySlug: e.target.value || null })}
                >
                  {categories?.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {tr(c.name, locale)}
                    </option>
                  ))}
                </NativeSelect>
              ) : (
                <Input
                  aria-label={`${t('homepage.sectionTitle')} (AR)`}
                  dir="rtl"
                  placeholder="AR"
                  value={s.title?.ar ?? ''}
                  disabled={!s.title?.fr}
                  onChange={(e) =>
                    patch(s.key, { title: s.title ? { ...s.title, ar: e.target.value } : null })
                  }
                  className="h-10"
                />
              )}
            </div>
            <ToggleRow
              label={s.isVisible ? t('common.visible') : t('common.hidden')}
              checked={s.isVisible}
              onChange={(v) => patch(s.key, { isVisible: v })}
            />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end">
        <Button disabled={!dirty || save.isPending} onClick={() => save.mutate(list)}>
          {save.isPending && <Spinner />} {t('actions.save')}
        </Button>
      </div>
    </Panel>
  )
}

function HeroAndAnnouncements() {
  const { t } = useTranslation('admin')
  const { draft, update, save, saving, dirty } = useSettingsDraft()
  if (!draft) return <PageLoader />
  const a = draft.appearance
  const hrefValid = [a.hero.primaryCta.href, a.hero.secondaryCta?.href].every(
    (h) => !h || safeHref.safeParse(h).success,
  )
  return (
    <>
      <Panel title={t('homepage.hero')} className="grid gap-5">
        <LocalizedField
          label={t('homepage.eyebrow')}
          value={a.hero.eyebrow}
          onChange={(v) => update((d) => void (d.appearance.hero.eyebrow = v.fr ? v : null))}
          maxLength={80}
          required={false}
        />
        <LocalizedField
          label={t('homepage.heroTitle')}
          value={a.hero.title}
          onChange={(v) => update((d) => void (d.appearance.hero.title = v))}
          maxLength={120}
        />
        <LocalizedField
          label={t('homepage.heroSubtitle')}
          value={a.hero.subtitle}
          onChange={(v) => update((d) => void (d.appearance.hero.subtitle = v))}
          multiline
          rows={2}
          maxLength={300}
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="grid gap-3 rounded-xl border p-4">
            <p className="text-sm font-semibold">{t('homepage.primaryCta')}</p>
            <LocalizedField
              label={t('homepage.ctaLabel')}
              value={a.hero.primaryCta.label}
              onChange={(v) => update((d) => void (d.appearance.hero.primaryCta.label = v))}
              maxLength={40}
            />
            <Input
              aria-label={t('homepage.ctaHref')}
              dir="ltr"
              value={a.hero.primaryCta.href}
              onChange={(e) => update((d) => void (d.appearance.hero.primaryCta.href = e.target.value))}
            />
          </div>
          <div className="grid gap-3 rounded-xl border p-4">
            <ToggleRow
              label={t('homepage.secondaryCta')}
              checked={!!a.hero.secondaryCta}
              onChange={(on) =>
                update(
                  (d) =>
                    void (d.appearance.hero.secondaryCta = on
                      ? { label: { fr: 'Réparer mon PC', ar: 'إصلاح حاسوبي' }, href: '/services/reparation' }
                      : null),
                )
              }
            />
            {a.hero.secondaryCta && (
              <>
                <LocalizedField
                  label={t('homepage.ctaLabel')}
                  value={a.hero.secondaryCta.label}
                  onChange={(v) =>
                    update(
                      (d) =>
                        void (d.appearance.hero.secondaryCta && (d.appearance.hero.secondaryCta.label = v)),
                    )
                  }
                  maxLength={40}
                />
                <Input
                  aria-label={t('homepage.ctaHref')}
                  dir="ltr"
                  value={a.hero.secondaryCta.href}
                  onChange={(e) =>
                    update(
                      (d) =>
                        void (
                          d.appearance.hero.secondaryCta &&
                          (d.appearance.hero.secondaryCta.href = e.target.value)
                        ),
                    )
                  }
                />
              </>
            )}
          </div>
        </div>
      </Panel>

      <Panel title={t('homepage.announcement')} className="grid gap-3">
        <ToggleRow
          label={t('homepage.announcementEnabled')}
          checked={a.announcement.enabled}
          onChange={(v) => update((d) => void (d.appearance.announcement.enabled = v))}
        />
        {a.announcement.items.map((item, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="flex-1">
              <LocalizedField
                label={`${t('homepage.announcementItem')} ${i + 1}`}
                value={item}
                onChange={(v) => update((d) => void (d.appearance.announcement.items[i] = v))}
                maxLength={140}
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive mt-6"
              onClick={() => update((d) => void d.appearance.announcement.items.splice(i, 1))}
              aria-label={t('actions.delete')}
            >
              <Trash2Icon className="size-4" />
            </Button>
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => update((d) => void d.appearance.announcement.items.push({ fr: '', ar: '' }))}
        >
          <PlusIcon /> {t('homepage.addAnnouncement')}
        </Button>
      </Panel>

      <Panel title={t('homepage.advantages')} className="grid gap-4">
        {a.advantages.map((adv, i) => (
          <div key={i} className="grid gap-3 rounded-xl border p-4">
            <div className="flex items-center gap-2">
              <span className="bg-primary/10 text-primary grid size-10 place-items-center rounded-xl">
                <DynamicIcon name={adv.icon} className="size-5" />
              </span>
              <NativeSelect
                className="h-10 max-w-48"
                aria-label={t('categories.icon')}
                value={adv.icon}
                onChange={(e) =>
                  update((d) => void ((d.appearance.advantages[i] as typeof adv).icon = e.target.value))
                }
              >
                {ICON_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </NativeSelect>
              <MoveButtons
                first={i === 0}
                last={i === a.advantages.length - 1}
                onUp={() =>
                  update((d) => void (d.appearance.advantages = moveItem(d.appearance.advantages, i, -1)))
                }
                onDown={() =>
                  update((d) => void (d.appearance.advantages = moveItem(d.appearance.advantages, i, 1)))
                }
              />
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive ms-auto"
                onClick={() => update((d) => void d.appearance.advantages.splice(i, 1))}
                aria-label={t('actions.delete')}
              >
                <Trash2Icon className="size-4" />
              </Button>
            </div>
            <LocalizedField
              label={t('homepage.advantageTitle')}
              value={adv.title}
              onChange={(v) => update((d) => void ((d.appearance.advantages[i] as typeof adv).title = v))}
              maxLength={60}
            />
            <LocalizedField
              label={t('homepage.advantageText')}
              value={adv.text}
              onChange={(v) => update((d) => void ((d.appearance.advantages[i] as typeof adv).text = v))}
              maxLength={160}
            />
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() =>
            update(
              (d) =>
                void d.appearance.advantages.push({
                  icon: 'store',
                  title: { fr: '', ar: '' },
                  text: { fr: '', ar: '' },
                }),
            )
          }
        >
          <PlusIcon /> {t('homepage.addAdvantage')}
        </Button>
      </Panel>
      <SaveBar dirty={dirty} saving={saving} onSave={save} disabled={!hrefValid} />
    </>
  )
}

export default function HomepageAdminPage() {
  const { t } = useTranslation('admin')
  const { isSuperAdmin } = useAdminSession()
  return (
    <AdminPage title={t('homepage.title')}>
      <div className="grid gap-6">
        <BannersPanel />
        {isSuperAdmin && (
          <>
            <SectionsPanel />
            <HeroAndAnnouncements />
          </>
        )}
      </div>
    </AdminPage>
  )
}
