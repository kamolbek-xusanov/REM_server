import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight, ChevronDown, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react'
import { useT } from '../i18n'
import { useCategories, useDebounced, useRates } from '../hooks'
import { useCurrency } from '../store/currency'
import { propertyService } from '../services'
import { CITIES, catName, cityName, convert, niceNumber } from '../lib/format'
import { Empty, ErrorState, Field, Page, Pagination } from '../components/ui'
import PropertyCard, { CardSkeleton } from '../components/PropertyCard'

const LIMIT = 9
const TEXT_KEYS = ['q', 'minPrice', 'maxPrice', 'minArea', 'maxArea']
const PARAM_KEYS = [
  'q',
  'city',
  'category',
  'type',
  'minPrice',
  'maxPrice',
  'priceCurrency',
  'rooms',
  'bathrooms',
  'minArea',
  'maxArea',
]

export default function Properties() {
  const t = useT()
  const [sp, setSp] = useSearchParams()
  const { data: cats = [] } = useCategories()
  const [open, setOpen] = useState(false)
  const cur = useCurrency((s) => s.cur)
  const rates = useRates()
  const get = (k) => sp.get(k) || ''
  const [moreOpen, setMoreOpen] = useState(() => ['minArea', 'maxArea', 'rooms', 'bathrooms'].some((k) => sp.get(k)))
  const set = (patch) => {
    const n = new URLSearchParams(sp)
    Object.entries(patch).forEach(([k, v]) => (v === '' || v == null ? n.delete(k) : n.set(k, v)))
    if (!('page' in patch)) n.delete('page')
    setSp(n, { replace: true })
  }
  const fromUrl = () => Object.fromEntries(TEXT_KEYS.map((k) => [k, get(k)]))
  const [draft, setDraft] = useState(fromUrl)
  const dd = useDebounced(draft, 500)
  const pushed = useRef(fromUrl())
  useEffect(() => {
    if (TEXT_KEYS.every((k) => dd[k] === get(k))) return
    pushed.current = dd
    const priceChanged = dd.minPrice !== get('minPrice') || dd.maxPrice !== get('maxPrice')
    set({ ...dd, ...(priceChanged && (dd.minPrice || dd.maxPrice) ? { priceCurrency: cur } : {}) })
  }, [dd])
  const spKey = sp.toString()
  useEffect(() => {
    const u = fromUrl()
    if (TEXT_KEYS.some((k) => u[k] !== pushed.current[k])) {
      pushed.current = u
      setDraft(u)
    }
  }, [spKey])
  const urlCur = get('priceCurrency')
  useEffect(() => {
    if (!urlCur || urlCur === cur || !(get('minPrice') || get('maxPrice'))) return
    const conv = (v) => (v ? String(niceNumber(convert(Number(v), urlCur, cur, rates))) : '')
    set({ minPrice: conv(get('minPrice')), maxPrice: conv(get('maxPrice')), priceCurrency: cur, page: get('page') })
  }, [cur])

  const params = { page: Number(get('page')) || 1, limit: LIMIT, sort: get('sort') || 'newest' }
  PARAM_KEYS.forEach((k) => get(k) && (params[k] = get(k)))
  if ((params.minPrice || params.maxPrice) && !params.priceCurrency) params.priceCurrency = cur
  const q = useQuery({
    queryKey: ['properties', params],
    queryFn: () => propertyService.list(params),
    placeholderData: keepPreviousData,
  })
  const reset = () => {
    const e = Object.fromEntries(TEXT_KEYS.map((k) => [k, '']))
    pushed.current = e
    setDraft(e)
    setSp({}, { replace: true })
  }
  const type = get('type')
  const active = PARAM_KEYS.some((k) => get(k))
  const priceCode = urlCur || cur

  const filters = (
    <div className="space-y-3">
      <div>
        <span className="label">{t('l.type')}</span>
        <div className="relative flex rounded-xl bg-ivory-100 p-1">
          {[
            ['', 'c.all'],
            ['SALE', 'type.SALE'],
            ['RENT', 'type.RENT'],
          ].map(([v, k]) => (
            <button
              key={v}
              onClick={() => set({ type: v })}
              aria-pressed={type === v}
              className={`relative flex-1 rounded-lg py-2 text-xs font-bold transition ${type === v ? 'text-white' : 'text-slate2-700 hover:text-accent'}`}
            >
              {type === v && (
                <motion.span
                  layoutId="ltype"
                  className="absolute inset-0 rounded-lg bg-wine-600"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">{t(k)}</span>
            </button>
          ))}
        </div>
      </div>
      <Field label={t('c.search')}>
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate2-500" />
          <input
            className="input !pl-10"
            value={draft.q}
            onChange={(e) => setDraft({ ...draft, q: e.target.value })}
            placeholder={t('top.searchPh')}
          />
        </div>
      </Field>
      <Field label={t('h.city')}>
        <select className="input" value={get('city')} onChange={(e) => set({ city: e.target.value })}>
          <option value="">{t('c.all')}</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {cityName(c, t)}
            </option>
          ))}
          {get('city') && !CITIES.includes(get('city')) && <option value={get('city')}>{get('city')}</option>}
        </select>
      </Field>
      <Field label={t('h.cat')}>
        <select className="input" value={get('category')} onChange={(e) => set({ category: e.target.value })}>
          <option value="">{t('c.all')}</option>
          {cats.map((c) => (
            <option key={c.id} value={c.slug}>
              {catName(c, t)}
            </option>
          ))}
        </select>
      </Field>
      <div>
        <span className="label">
          {t('l.price')} · {priceCode}
        </span>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min="0"
            aria-label={t('l.min')}
            placeholder={t('l.min')}
            className="input"
            value={draft.minPrice}
            onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })}
          />
          <input
            type="number"
            min="0"
            aria-label={t('l.max')}
            placeholder={t('l.max')}
            className="input"
            value={draft.maxPrice}
            onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => setMoreOpen(!moreOpen)}
        aria-expanded={moreOpen}
        className="flex w-full items-center justify-between px-1 text-sm font-semibold text-slate2-700 transition hover:text-accent"
      >
        {t('l.more')}
        <ChevronDown size={16} className={`transition ${moreOpen ? 'rotate-180' : ''}`} />
      </button>
      {moreOpen && (
        <div className="space-y-3">
          <div>
            <span className="label">
              {t('d.area')} · {t('c.sqm')}
            </span>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                aria-label={t('l.from')}
                placeholder={t('l.from')}
                className="input"
                value={draft.minArea}
                onChange={(e) => setDraft({ ...draft, minArea: e.target.value })}
              />
              <input
                type="number"
                min="0"
                aria-label={t('l.to')}
                placeholder={t('l.to')}
                className="input"
                value={draft.maxArea}
                onChange={(e) => setDraft({ ...draft, maxArea: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('l.rooms')}>
              <select className="input" value={get('rooms')} onChange={(e) => set({ rooms: e.target.value })}>
                <option value="">{t('c.any')}</option>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('p.baths')}>
              <select className="input" value={get('bathrooms')} onChange={(e) => set({ bathrooms: e.target.value })}>
                <option value="">{t('c.any')}</option>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>
      )}
      <button className="btn-ghost w-full" onClick={reset} disabled={!active}>
        <X size={16} />
        {t('l.reset')}
      </button>
    </div>
  )
  return (
    <Page className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">{t('l.title')}</h1>
          <p className="mt-1 text-slate2-500" aria-live="polite">
            {q.data ? t('l.found', { n: q.data.total }) : '\u00A0'}
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button className="btn-ghost shrink-0 xl:hidden" onClick={() => setOpen(!open)} aria-expanded={open}>
            <SlidersHorizontal size={16} />
            {t('l.filters')}
          </button>
          <select
            aria-label={t('l.sort')}
            className="input min-w-0 flex-1 sm:!w-auto sm:flex-none"
            value={get('sort') || 'newest'}
            onChange={(e) => set({ sort: e.target.value })}
          >
            <option value="newest">{t('l.new')}</option>
            <option value="price_asc">{t('l.asc')}</option>
            <option value="price_desc">{t('l.desc')}</option>
          </select>
          <Link
            to={`/map${spKey ? `?${spKey}` : ''}`}
            className="btn-dark btn-nav shrink-0 !px-3.5 sm:!px-5"
            aria-label={t('nav.map')}
          >
            <MapIcon size={16} />
            <span className="hidden sm:inline">{t('nav.map')}</span>
            <ArrowRight size={15} className="arrow hidden sm:block" />
          </Link>
        </div>
      </div>
      <div className="grid gap-8 xl:grid-cols-[300px_1fr]">
        <aside
          className={`${open ? 'block' : 'hidden'} card filter-scroll h-fit p-4 [&_.input]:py-2.5 xl:sticky xl:top-20 xl:block xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto`}
        >
          {filters}
        </aside>
        <div className="min-w-0">
          {q.isError ? (
            <ErrorState error={q.error} onRetry={q.refetch} />
          ) : q.isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 2xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          ) : q.data.items.length === 0 ? (
            <Empty title={t('l.empty')} sub={t('l.emptyD')}>
              <button className="btn-dark" onClick={reset}>
                {t('l.reset')}
              </button>
            </Empty>
          ) : (
            <>
              <div
                className={`grid grid-cols-2 gap-3 transition-opacity sm:gap-6 2xl:grid-cols-3 ${q.isPlaceholderData ? 'opacity-60' : ''}`}
              >
                {q.data.items.map((p, i) => (
                  <PropertyCard key={p.id} p={p} i={i} />
                ))}
              </div>
              <Pagination
                page={q.data.page}
                totalPages={q.data.totalPages}
                onChange={(n) => {
                  set({ page: n })
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              />
            </>
          )}
        </div>
      </div>
    </Page>
  )
}
