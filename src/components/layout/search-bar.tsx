import { FolderIcon, SearchIcon, TagIcon, XIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { ProductImage } from '@/components/product/product-image'
import { Spinner } from '@/components/ui/feedback'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { useOnline, useSuggestions } from '@/hooks/queries'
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
  const query = term.trim()
  const debounced = useDebouncedValue(query, 250)
  const online = useOnline()
  const ready = query.length >= 2 && query === debounced
  const { data, isFetching, isError, refetch } = useSuggestions(debounced, open && ready)
  const items = ready ? (data ?? []) : []
  const waiting = online && query.length >= 2 && (!ready || (isFetching && !data))
  const cached = ready && Boolean(data) && (!online || isError)

  useEffect(() => setActive(-1), [debounced])
  useEffect(() => {
    if (active >= 0) document.getElementById(`${id}-opt-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, id])
  useEffect(() => {
    setTerm(new URLSearchParams(location.search).get('q')?.slice(0, 100) ?? '')
    setOpen(false)
    setActive(-1)
  }, [location.pathname, location.search])

  const hrefOf = (s: SearchSuggestion) =>
    s.kind === 'product'
      ? `/produit/${s.slug}`
      : s.kind === 'category'
        ? `/categorie/${s.slug}`
        : `/boutique?marque=${s.slug}`

  const go = (href: string) => {
    if (!online) return
    setOpen(false)
    inputRef.current?.blur()
    onNavigate?.()
    navigate(href)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const chosen = open && active >= 0 ? items[active] : undefined
    if (chosen) return go(hrefOf(chosen))
    if (query) go(`/recherche?q=${encodeURIComponent(query)}`)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) setOpen(true)
    if (!online && e.key !== 'Escape') return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(items.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(-1, a - 1))
    } else if (e.key === 'Escape') {
      setOpen(false)
      setActive(-1)
    }
  }

  const showPanel = open && term.trim().length > 0
  const groups: { key: SearchSuggestion['kind']; label: string }[] = [
    { key: 'product', label: t('search.products') },
    { key: 'category', label: t('search.categories') },
    { key: 'brand', label: t('search.brands') },
  ]

  return (
    <form
      role="search"
      onSubmit={submit}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setOpen(false)
          setActive(-1)
        }
      }}
      className={cn('relative', className)}
    >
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
        aria-controls={showPanel ? `${id}-list` : undefined}
        aria-autocomplete="list"
        aria-activedescendant={showPanel && items[active] ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        enterKeyHint="search"
        autoFocus={autoFocus}
        value={term}
        maxLength={100}
        placeholder={t('header.searchPlaceholder')}
        onChange={(e) => {
          setTerm(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="storefront-search border-input bg-muted/50 placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-primary/15 h-11 w-full rounded-full border ps-10 pe-10 text-base transition outline-none focus:ring-4 [&::-webkit-search-cancel-button]:hidden"
      />
      <span className="absolute end-2 top-1/2 flex -translate-y-1/2 items-center">
        {open && waiting ? (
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
        <div className="bg-popover shadow-lift animate-in fade-in-0 slide-in-from-top-1 absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[min(70dvh,calc(100dvh-9rem))] overflow-y-auto rounded-2xl border p-2">
          {query.length < 2 || waiting || !online || (ready && (isError || items.length === 0)) ? (
            <p role="status" className="text-muted-foreground px-3 py-2 text-sm wrap-anywhere">
              {query.length < 2
                ? t('search.minChars')
                : waiting
                  ? t('common.loading')
                  : cached
                    ? t('search.cached')
                    : !online
                      ? t('search.offline')
                      : isError
                        ? t('search.error')
                        : t('search.noResults', { q: query })}
            </p>
          ) : null}
          <div id={`${id}-list`} role="listbox" aria-label={t('search.suggestions')}>
            {groups.map((g) => {
              const list = items.filter((s) => s.kind === g.key)
              if (!list.length) return null
              return (
                <div key={g.key} role="group" aria-labelledby={`${id}-${g.key}`} className="mb-1">
                  <p
                    id={`${id}-${g.key}`}
                    className="text-muted-foreground px-3 pt-2 pb-1 text-[0.7rem] font-semibold tracking-wider uppercase"
                  >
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
                        tabIndex={-1}
                        aria-disabled={!online}
                        aria-selected={idx === active}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => go(hrefOf(s))}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start text-sm transition',
                          idx === active ? 'bg-muted' : online && 'hover:bg-muted/70',
                        )}
                      >
                        {s.kind === 'product' ? (
                          <>
                            <span className="bg-muted size-11 shrink-0 overflow-hidden rounded-lg">
                              <ProductImage src={s.imageUrl} alt="" />
                            </span>
                            <span className="min-w-0 flex-1 wrap-anywhere">
                              <span className="line-clamp-1 font-medium">{tr(s.label, locale)}</span>
                              <span className="flex flex-wrap items-baseline gap-x-2 text-xs">
                                <bdi className="text-muted-foreground">{s.sku}</bdi>
                                <span className="font-semibold tabular-nums">
                                  {s.price == null
                                    ? t('product.priceOnRequest')
                                    : formatPrice(s.price, locale)}
                                </span>
                                <span className="text-muted-foreground">
                                  {t(`stock.${s.stockState}`, { count: s.stock })}
                                </span>
                              </span>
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
                            <span className="min-w-0 font-medium wrap-anywhere">
                              {s.kind === 'category' ? tr(s.label, locale) : s.label}
                            </span>
                          </>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
          {ready && online && isError && (
            <button
              type="button"
              onClick={() => {
                inputRef.current?.focus()
                void refetch()
              }}
              className="hover:bg-muted min-h-11 rounded-xl px-3 py-2 text-sm font-semibold"
            >
              {t('common.retry')}
            </button>
          )}
          {query.length >= 2 && (
            <button
              type="submit"
              disabled={!online}
              className="text-primary hover:bg-primary/5 mt-1 min-h-11 w-full rounded-xl px-3 py-2.5 text-start text-sm font-semibold wrap-anywhere"
            >
              {t('search.seeAllResults', { q: query })}
            </button>
          )}
        </div>
      )}
    </form>
  )
}
