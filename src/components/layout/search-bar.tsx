import { FolderIcon, SearchIcon, TagIcon, XIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { ProductImage } from '@/components/product/product-image'
import { Spinner } from '@/components/ui/feedback'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { useSuggestions } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { cn } from '@/lib/utils'
import type { SearchSuggestion } from '@/types/domain'

/** Accessible combobox search with debounced suggestions (products, categories, brands). */
export function SearchBar({
  className,
  autoFocus,
  onNavigate,
}: {
  className?: string
  autoFocus?: boolean
  onNavigate?: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const navigate = useNavigate()
  const location = useLocation()
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [term, setTerm] = useState(() => new URLSearchParams(location.search).get('q') ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const debounced = useDebouncedValue(term.trim(), 250)
  const { data, isFetching } = useSuggestions(debounced)
  const items = debounced.length >= 2 ? (data ?? []) : []

  useEffect(() => setActive(-1), [debounced])
  useEffect(() => setOpen(false), [location.pathname])

  const hrefOf = (s: SearchSuggestion) =>
    s.kind === 'product'
      ? `/produit/${s.slug}`
      : s.kind === 'category'
        ? `/categorie/${s.slug}`
        : `/boutique?marque=${s.slug}`

  const go = (href: string) => {
    setOpen(false)
    inputRef.current?.blur()
    onNavigate?.()
    navigate(href)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const chosen = active >= 0 ? items[active] : undefined
    if (chosen) return go(hrefOf(chosen))
    if (term.trim()) go(`/recherche?q=${encodeURIComponent(term.trim())}`)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) setOpen(true)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(items.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(-1, a - 1))
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const showPanel = open && term.trim().length > 0
  const groups: { key: SearchSuggestion['kind']; label: string }[] = [
    { key: 'product', label: t('search.products') },
    { key: 'category', label: t('search.categories') },
    { key: 'brand', label: t('search.brands') },
  ]

  return (
    <form role="search" onSubmit={submit} className={cn('relative', className)}>
      <label htmlFor={`${id}-input`} className="sr-only">
        {t('common.search')}
      </label>
      <SearchIcon className="text-muted-foreground pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2" />
      <input
        ref={inputRef}
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        enterKeyHint="search"
        autoFocus={autoFocus}
        value={term}
        maxLength={100}
        placeholder={t('header.searchPlaceholder')}
        onChange={(e) => {
          setTerm(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
        className="border-input bg-muted/50 placeholder:text-muted-foreground/80 focus:border-primary focus:bg-card focus:ring-primary/15 h-11 w-full rounded-xl border ps-10 pe-10 text-[0.95rem] transition outline-none focus:ring-4 [&::-webkit-search-cancel-button]:hidden"
      />
      <span className="absolute end-2 top-1/2 flex -translate-y-1/2 items-center">
        {isFetching && debounced.length >= 2 ? (
          <Spinner className="text-muted-foreground me-1.5 size-4" />
        ) : term ? (
          <button
            type="button"
            onClick={() => {
              setTerm('')
              inputRef.current?.focus()
            }}
            className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md p-1.5"
            aria-label={t('common.close')}
          >
            <XIcon className="size-4" />
          </button>
        ) : null}
      </span>

      {showPanel && (
        <div
          id={`${id}-list`}
          role="listbox"
          className="bg-popover shadow-lift animate-in fade-in-0 slide-in-from-top-1 absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[70vh] overflow-y-auto rounded-2xl border p-2"
        >
          {term.trim().length < 2 ? (
            <p className="text-muted-foreground px-3 py-3 text-sm">{t('search.minChars')}</p>
          ) : items.length === 0 && !isFetching ? (
            <p className="text-muted-foreground px-3 py-3 text-sm">
              {t('search.noResults', { q: term.trim() })}
            </p>
          ) : (
            groups.map((g) => {
              const list = items.filter((s) => s.kind === g.key)
              if (!list.length) return null
              return (
                <div key={g.key} className="mb-1">
                  <p className="text-muted-foreground px-3 pt-2 pb-1 text-[0.7rem] font-semibold tracking-wider uppercase">
                    {g.label}
                  </p>
                  {list.map((s) => {
                    const idx = items.indexOf(s)
                    return (
                      <button
                        key={`${s.kind}-${s.id}`}
                        id={`${id}-opt-${idx}`}
                        type="button"
                        role="option"
                        aria-selected={idx === active}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => go(hrefOf(s))}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start text-sm transition',
                          idx === active ? 'bg-muted' : 'hover:bg-muted/70',
                        )}
                      >
                        {s.kind === 'product' ? (
                          <>
                            <span className="bg-muted size-11 shrink-0 overflow-hidden rounded-lg">
                              <ProductImage src={s.imageUrl} alt="" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="line-clamp-1 font-medium">{tr(s.label, locale)}</span>
                              <span className="text-muted-foreground text-xs">{s.sku}</span>
                            </span>
                            <span className="shrink-0 font-semibold tabular-nums">
                              {s.price == null ? t('product.priceOnRequest') : formatPrice(s.price, locale)}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-lg">
                              {s.kind === 'category' ? (
                                <FolderIcon className="size-4" />
                              ) : (
                                <TagIcon className="size-4" />
                              )}
                            </span>
                            <span className="font-medium">
                              {s.kind === 'category' ? tr(s.label, locale) : s.label}
                            </span>
                          </>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
          {term.trim().length >= 2 && (
            <button
              type="submit"
              onMouseDown={(e) => e.preventDefault()}
              className="text-primary hover:bg-primary/5 mt-1 w-full rounded-xl px-3 py-2.5 text-start text-sm font-semibold"
            >
              {t('search.seeAllResults', { q: term.trim() })}
            </button>
          )}
        </div>
      )}
    </form>
  )
}
