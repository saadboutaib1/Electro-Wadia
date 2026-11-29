import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Checkbox } from '@/components/ui/controls'
import { Input, Label } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import type { CatalogFacets, Category, ProductCondition, ProductQuery } from '@/types/domain'

export const CONDITIONS: ProductCondition[] = ['new', 'refurbished', 'used']

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-border/70 border-b py-5 first:pt-0 last:border-0">
      <legend className="mb-3 text-sm font-bold">{title}</legend>
      <div className="grid gap-2.5">{children}</div>
    </fieldset>
  )
}

function CheckRow({
  id,
  label,
  count,
  checked,
  onChange,
}: {
  id: string
  label: string
  count?: number
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      <Label
        htmlFor={id}
        className="flex flex-1 cursor-pointer items-center justify-between gap-2 font-normal"
      >
        <span>{label}</span>
        {count != null && <span className="text-muted-foreground text-xs tabular-nums">{count}</span>}
      </Label>
    </div>
  )
}

interface Props {
  query: ProductQuery
  facets: CatalogFacets | undefined
  categoryLinks: Category[]
  onCategoryNavigate?: () => void
  onChange: (patch: Partial<ProductQuery>) => void
  idPrefix: string
}

export function CatalogFilters({
  query,
  facets,
  categoryLinks,
  onCategoryNavigate,
  onChange,
  idPrefix,
}: Props) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [min, setMin] = useState(query.minPrice?.toString() ?? '')
  const [max, setMax] = useState(query.maxPrice?.toString() ?? '')

  useEffect(() => {
    setMin(query.minPrice?.toString() ?? '')
    setMax(query.maxPrice?.toString() ?? '')
  }, [query.minPrice, query.maxPrice])

  const toggle = <T,>(list: T[] | undefined, value: T, on: boolean) => {
    const set = new Set(list ?? [])
    if (on) set.add(value)
    else set.delete(value)
    return [...set]
  }

  const applyPrice = () => {
    const parse = (v: string) =>
      v.trim() && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : undefined
    onChange({ minPrice: parse(min), maxPrice: parse(max) })
  }

  return (
    <div>
      {categoryLinks.length > 0 && (
        <Group title={t(query.categorySlug ? 'catalog.subcategories' : 'nav.categories')}>
          {categoryLinks.map((c) => (
            <Link
              key={c.id}
              to={`/categorie/${c.slug}`}
              onClick={onCategoryNavigate}
              className="text-muted-foreground hover:text-primary flex min-h-11 items-center rounded-sm text-sm wrap-anywhere lg:min-h-6"
            >
              {tr(c.name, locale)}
            </Link>
          ))}
        </Group>
      )}

      {facets && facets.brands.length > 0 && (
        <Group title={t('filters.brand')}>
          {facets.brands.map(({ brand, count }) => (
            <CheckRow
              key={brand.id}
              id={`${idPrefix}-brand-${brand.slug}`}
              label={brand.name}
              count={count}
              checked={!!query.brandSlugs?.includes(brand.slug)}
              onChange={(on) => onChange({ brandSlugs: toggle(query.brandSlugs, brand.slug, on) })}
            />
          ))}
        </Group>
      )}

      <Group title={t('filters.price')}>
        <form
          className="grid grid-cols-2 gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            applyPrice()
          }}
        >
          <div className="grid gap-1">
            <Label htmlFor={`${idPrefix}-min`} className="text-muted-foreground text-xs">
              {t('filters.min')}
            </Label>
            <Input
              id={`${idPrefix}-min`}
              inputMode="numeric"
              value={min}
              onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))}
              placeholder={facets ? String(facets.priceRange.min) : ''}
              className="h-10"
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor={`${idPrefix}-max`} className="text-muted-foreground text-xs">
              {t('filters.max')}
            </Label>
            <Input
              id={`${idPrefix}-max`}
              inputMode="numeric"
              value={max}
              onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))}
              placeholder={facets ? String(facets.priceRange.max) : ''}
              className="h-10"
            />
          </div>
          <Button type="submit" size="sm" variant="soft" className="col-span-2 h-10">
            {t('filters.apply')}
          </Button>
        </form>
      </Group>

      <Group title={t('filters.availability')}>
        <CheckRow
          id={`${idPrefix}-stock`}
          label={t('filters.inStockOnly')}
          checked={!!query.inStockOnly}
          onChange={(v) => onChange({ inStockOnly: v || undefined })}
        />
        <CheckRow
          id={`${idPrefix}-promo`}
          label={t('filters.promoOnly')}
          checked={!!query.promoOnly}
          onChange={(v) => onChange({ promoOnly: v || undefined })}
        />
      </Group>

      <Group title={t('filters.condition')}>
        {CONDITIONS.map((c) => (
          <CheckRow
            key={c}
            id={`${idPrefix}-cond-${c}`}
            label={t(`condition.${c}`)}
            checked={!!query.conditions?.includes(c)}
            onChange={(on) => onChange({ conditions: toggle(query.conditions, c, on) })}
          />
        ))}
      </Group>

      {facets?.specs.map((spec) => (
        <Group key={spec.key} title={tr(spec.label, locale)}>
          {spec.values.slice(0, 12).map((v) => (
            <CheckRow
              key={v.value}
              id={`${idPrefix}-spec-${spec.key}-${v.value}`}
              label={v.value}
              count={v.count}
              checked={!!query.specs?.[spec.key]?.includes(v.value)}
              onChange={(on) =>
                onChange({
                  specs: { ...query.specs, [spec.key]: toggle(query.specs?.[spec.key], v.value, on) },
                })
              }
            />
          ))}
        </Group>
      ))}
    </div>
  )
}
