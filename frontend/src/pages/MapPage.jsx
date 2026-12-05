import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight, List, MapPin } from 'lucide-react'
import { useT } from '../i18n'
import { useCategories, useMoney } from '../hooks'
import { propertyService } from '../services'
import { imageUrl, onImgError } from '../lib/api'
import { CITIES, catName, cityName, sortedImages } from '../lib/format'
import { Empty, ErrorState, Page, Skeleton } from '../components/ui'
import { VillaArt } from '../components/art'
import { PropertyMap } from '../components/MapView'

const KEYS = [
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

export default function MapPage() {
  const t = useT()
  const fmt = useMoney()
  const [sp, setSp] = useSearchParams()
  const { data: cats = [] } = useCategories()
  const [sel, setSel] = useState(null)
  const refs = useRef({})
  const mapBox = useRef(null)
  const get = (k) => sp.get(k) || ''
  const set = (patch) => {
    const n = new URLSearchParams(sp)
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)))
    setSp(n, { replace: true })
  }
  const params = {}
  KEYS.forEach((k) => get(k) && (params[k] = get(k)))
  const q = useQuery({
    queryKey: ['map', params],
    queryFn: () => propertyService.map(params),
    placeholderData: keepPreviousData,
  })
  const items = q.data || []
  useEffect(() => {
    if (sel) refs.current[sel]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [sel])
  const type = get('type')
  const sCls = 'input !w-auto'
  return (
    <Page className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">{t('nav.map')}</h1>
          <p className="mt-1 text-slate2-500" aria-live="polite">
            {q.data ? t('map.count', { n: items.length }) : '\u00A0'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-ivory-100 p-1">
            {[
              ['', 'c.all'],
              ['SALE', 'type.SALE'],
              ['RENT', 'type.RENT'],
            ].map(([v, k]) => (
              <button
                key={v}
                onClick={() => set({ type: v })}
                aria-pressed={type === v}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition ${type === v ? 'bg-wine-600 text-white' : 'text-slate2-700 hover:text-accent'}`}
              >
                {t(k)}
              </button>
            ))}
          </div>
          <select
            aria-label={t('h.city')}
            className={sCls}
            value={get('city')}
            onChange={(e) => set({ city: e.target.value })}
          >
            <option value="">{t('top.anyCity')}</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {cityName(c, t)}
              </option>
            ))}
          </select>
          <select
            aria-label={t('h.cat')}
            className={sCls}
            value={get('category')}
            onChange={(e) => set({ category: e.target.value })}
          >
            <option value="">{t('top.anyType')}</option>
            {cats.map((c) => (
              <option key={c.id} value={c.slug}>
                {catName(c, t)}
              </option>
            ))}
          </select>
          <Link to={`/properties${sp.toString() ? `?${sp}` : ''}`} className="btn-dark btn-nav">
            <List size={16} />
            {t('nav.properties')}
            <ArrowRight size={15} className="arrow" />
          </Link>
        </div>
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <div className="grid gap-5 lg:h-[calc(100vh-15rem)] lg:min-h-[480px] lg:grid-cols-[360px_1fr]">
          <div className="order-2 space-y-3 lg:order-1 lg:overflow-y-auto lg:pr-1">
            {q.isLoading ? (
              [0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)
            ) : !items.length ? (
              <Empty icon={MapPin} title={t('map.empty')} sub={t('map.emptyD')} />
            ) : (
              items.map((p) => {
                const img = sortedImages(p)[0]
                return (
                  <button
                    key={p.id}
                    ref={(el) => {
                      refs.current[p.id] = el
                    }}
                    onClick={() => {
                      setSel(p.id)
                      if (window.innerWidth < 1024)
                        mapBox.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }}
                    aria-pressed={sel === p.id}
                    className={`card flex w-full items-center gap-3 p-2.5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-lift ${sel === p.id ? 'ring-2 ring-wine-600' : ''}`}
                  >
                    <span className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-ink-800">
                      {img ? (
                        <img
                          onError={onImgError}
                          src={imageUrl(img.url)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <VillaArt className="h-full w-full" tone={p.id} />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif text-xl font-bold text-accent">{fmt(p)}</span>
                      <span className="block truncate text-sm font-bold">{p.title}</span>
                      <span className="block truncate text-xs text-slate2-500">
                        {cityName(p.city, t)}, {p.address}
                      </span>
                      {sel === p.id && (
                        <Link
                          to={`/properties/${p.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="link-u mt-1 inline-flex items-center gap-1 text-xs"
                        >
                          {t('c.view')}
                          <ArrowRight size={12} />
                        </Link>
                      )}
                    </span>
                  </button>
                )
              })
            )}
          </div>
          <div
            ref={mapBox}
            className="relative order-1 h-[55vh] overflow-hidden rounded-xl2 border border-ivory-200 shadow-soft lg:order-2 lg:h-auto"
          >
            <PropertyMap
              items={items}
              selectedId={sel}
              onSelect={(p) => setSel(p.id)}
              focusSelected
              className="h-full w-full"
            />
          </div>
        </div>
      )}
    </Page>
  )
}
