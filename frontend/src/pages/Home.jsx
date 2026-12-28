import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  BedDouble,
  Bath,
  ChevronLeft,
  ChevronRight,
  Home as HomeIcon,
  MapPin,
  Maximize,
} from 'lucide-react'
import { useT } from '../i18n'
import { useMediaQuery, useMoney } from '../hooks'
import { propertyService } from '../services'
import { imageUrl, onImgError } from '../lib/api'
import { cityName, sortedImages } from '../lib/format'
import { Empty, Page, Reveal } from '../components/ui'
import PropertyCard, { CardSkeleton } from '../components/PropertyCard'
import { CityArt, VillaArt } from '../components/art'
import { PropertyMap } from '../components/MapView'

const CITY_KIND = { Samarqand: 'dome', Toshkent: 'skyline', Buxoro: 'tower' }

function Hero() {
  const t = useT()
  return (
    <section className="relative isolate flex min-h-[250px] items-end overflow-hidden rounded-2xl bg-ink-900 shadow-lift sm:min-h-[480px] sm:rounded-3xl">
      <VillaArt priority className="absolute inset-0 -z-10 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/85 via-ink-950/10 to-transparent sm:hidden" />
      <div className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-ink-950/80 via-ink-950/25 to-transparent sm:block" />
      <div className="p-4 sm:p-10">
        <span className="inline-block rounded-md bg-wine-600 px-3 py-1 text-[11px] font-bold uppercase tracking-[.18em] text-white">
          {t('h.badge')}
        </span>
        <h1 className="mt-2 max-w-xl text-4xl font-semibold leading-[1.05] text-white sm:mt-4 sm:text-6xl">
          {t('h.t1')} <span className="text-gold-300">{t('h.t2')}</span>
        </h1>
        <p className="mt-2 max-w-md text-sm text-cream/90 sm:mt-4 sm:text-base">{t('h.sub')}</p>
      </div>
    </section>
  )
}

function ExploreLocation() {
  const t = useT()
  const fmt = useMoney()
  const [sel, setSel] = useState(null)
  const mapItems = useQuery({ queryKey: ['map', 'home'], queryFn: () => propertyService.map({}) })
  const stats = useQuery({ queryKey: ['stats'], queryFn: propertyService.stats })
  const items = mapItems.data || []
  const cur = items.find((p) => p.id === sel) || items[0]
  const cities = stats.data?.byCity?.length
    ? stats.data.byCity.slice(0, 3)
    : ['Samarqand', 'Toshkent', 'Buxoro'].map((city) => ({ city, count: 0 }))
  const img = cur && sortedImages(cur)[0]
  return (
    <aside className="card flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">{t('home.explore')}</h2>
        <Link to="/map" className="link-u inline-flex items-center gap-1 text-sm">
          {t('h.all')}
          <ArrowRight size={14} />
        </Link>
      </div>
      <div className="relative h-52 overflow-hidden rounded-xl">
        <PropertyMap
          items={items}
          selectedId={cur?.id}
          onSelect={(p) => setSel(p.id)}
          interactive={false}
          className="h-full w-full"
        />
        {cur && (
          <Link
            to={`/properties/${cur.id}`}
            className="absolute inset-x-3 bottom-3 z-[500] flex items-center gap-3 rounded-xl bg-paper/95 p-2 pr-3 shadow-lift backdrop-blur transition hover:-translate-y-0.5"
          >
            <span className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-ink-800">
              {img ? (
                <img onError={onImgError} src={imageUrl(img.url)} alt="" className="h-full w-full object-cover" />
              ) : (
                <VillaArt className="h-full w-full" tone={cur.id} />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{cur.title}</span>
              <span className="block font-serif text-lg font-bold text-accent">{fmt(cur)}</span>
            </span>
            <span className="grid h-8 w-8 place-items-center rounded-full border border-ivory-200">
              <ArrowRight size={15} />
            </span>
          </Link>
        )}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {cities.map((c) => (
          <Link
            key={c.city}
            to={`/properties?city=${encodeURIComponent(c.city)}`}
            className="group overflow-hidden rounded-xl border border-ivory-200 bg-paper transition duration-300 hover:-translate-y-1 hover:shadow-lift"
          >
            <div className="h-16 overflow-hidden">
              <CityArt
                kind={CITY_KIND[c.city]}
                className="h-full w-full transition duration-500 group-hover:scale-110"
              />
            </div>
            <div className="flex items-end justify-between gap-1 p-2.5">
              <div className="min-w-0">
                <p className="text-[13px] font-bold leading-tight">{cityName(c.city, t)}</p>
                <p className="truncate text-[11px] font-medium text-slate2-500">{t('home.props', { n: c.count })}</p>
              </div>
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ivory-100 transition group-hover:bg-wine-600 group-hover:text-white">
                <ArrowRight size={12} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </aside>
  )
}

function Featured({ items }) {
  const t = useT()
  const fmt = useMoney()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = items.length
  useEffect(() => {
    if (n < 2 || paused) return
    const id = setInterval(() => setI((x) => (x + 1) % n), 6500)
    return () => clearInterval(id)
  }, [n, paused])
  if (!n) return null
  const p = items[i % n]
  const img = sortedImages(p)[0]
  const go = (d) => setI((x) => (x + d + n) % n)
  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      className="relative isolate overflow-hidden rounded-3xl bg-ink-900 text-cream shadow-lift"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={p.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="relative grid min-h-[230px] md:min-h-[300px] md:grid-cols-[1.05fr_1fr]"
        >
          <div className="relative z-10 flex flex-col justify-center gap-2 p-4 pb-14 sm:gap-3 sm:p-10 sm:pb-16">
            <span className="w-fit rounded-md bg-wine-600 px-3 py-1 text-[11px] font-bold uppercase tracking-[.18em] text-white">
              {t('home.featuredBadge')}
            </span>
            <h2 className="text-3xl font-semibold leading-tight sm:text-5xl">{p.title}</h2>
            <p className="flex items-center gap-2 font-serif text-base text-cream/90 sm:text-xl">
              <MapPin size={18} className="shrink-0 text-gold-400" />
              {cityName(p.city, t)}, {p.address}
            </p>
            <p className="font-serif text-3xl font-bold text-gold-300 sm:text-4xl">{fmt(p)}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-cream/90">
              {p.rooms > 0 && (
                <span className="flex items-center gap-1.5">
                  <BedDouble size={17} />
                  {p.rooms} {t('c.rooms')}
                </span>
              )}
              {p.bathrooms > 0 && (
                <span className="flex items-center gap-1.5">
                  <Bath size={17} />
                  {p.bathrooms} {t('c.baths')}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Maximize size={17} />
                {p.area} {t('c.sqm')}
              </span>
            </div>
            <Link
              to={`/properties/${p.id}`}
              className="btn-sand btn-nav mt-1 w-fit !rounded-full !py-2 text-sm sm:mt-2 sm:!py-3 sm:text-base"
            >
              {t('home.viewProp')}
              <span className="grid h-7 w-7 place-items-center rounded-full bg-wine-600 text-white">
                <ArrowRight size={15} className="arrow" />
              </span>
            </Link>
          </div>
          <div className="absolute inset-y-0 right-0 w-full md:w-[62%]">
            {img ? (
              <img
                onError={onImgError}
                src={imageUrl(img.url)}
                alt={img.altText || p.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <VillaArt className="h-full w-full" tone={p.id} />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-ink-900 via-ink-900/70 to-transparent md:via-ink-900/20" />
          </div>
        </motion.div>
      </AnimatePresence>
      {n > 1 && (
        <div className="absolute bottom-4 right-4 z-20 flex items-center gap-3 sm:bottom-6 sm:right-6">
          <span className="text-sm font-bold tabular-nums text-cream/90" aria-live="polite">
            {(i % n) + 1} / {n}
          </span>
          {[
            [-1, ChevronLeft, 'c.prev'],
            [1, ChevronRight, 'c.next'],
          ].map(([d, I, k]) => (
            <button
              key={d}
              onClick={() => go(d)}
              aria-label={t(k)}
              className="grid h-10 w-10 place-items-center rounded-full border border-cream/50 bg-ink-900/60 text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-gold-400 hover:text-ink-900"
            >
              <I size={18} />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export default function Home() {
  const t = useT()
  const wide = useMediaQuery('(min-width: 1280px)')
  const list = useQuery({
    queryKey: ['properties', 'home'],
    queryFn: () => propertyService.list({ limit: 8, sort: 'newest' }),
  })
  const items = list.data?.items || []
  return (
    <Page className="space-y-6 px-4 py-4 sm:space-y-10 sm:px-6 sm:py-6 lg:px-8">
      <div className={wide ? 'grid gap-6 xl:grid-cols-[1fr_400px]' : ''}>
        <Hero />
        {wide && <ExploreLocation />}
      </div>
      <Featured
        items={items
          .filter((p) => sortedImages(p).length)
          .concat(items.filter((p) => !sortedImages(p).length))
          .slice(0, 3)}
      />
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-3xl font-bold">{t('home.featured')}</h2>
          <Link to="/properties" className="link-u inline-flex items-center gap-1.5 text-sm">
            {t('home.viewAllProps')}
            <ArrowRight size={15} />
          </Link>
        </div>
        {list.isError ? (
          <Empty title={t('c.err')}>
            <button className="btn-dark" onClick={() => list.refetch()}>
              {t('c.retry')}
            </button>
          </Empty>
        ) : list.isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : !items.length ? (
          <Empty icon={HomeIcon} title={t('l.empty')} sub={t('u.noPropsD')}>
            <Link to="/dashboard/properties/new" className="btn-wine btn-nav">
              {t('nav.add')}
              <ArrowRight size={16} className="arrow" />
            </Link>
          </Empty>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
            {items.map((p, i) => (
              <PropertyCard key={p.id} p={p} i={i} />
            ))}
          </div>
        )}
      </section>
      <Reveal>
        <section className="relative isolate overflow-hidden rounded-3xl bg-ink-900 p-8 text-center text-cream sm:p-12">
          <VillaArt className="absolute inset-0 -z-10 h-full w-full opacity-30" tone={2} />
          <div className="absolute inset-0 -z-10 bg-ink-950/55" />
          <h2 className="mx-auto max-w-xl text-3xl font-semibold sm:text-5xl">{t('h.ctaT')}</h2>
          <p className="mx-auto mt-3 max-w-lg text-cream/90">{t('h.ctaD')}</p>
          <Link to="/dashboard/properties/new" className="btn-sand btn-nav mt-6 !rounded-full !px-8 !py-3.5">
            {t('nav.add')}
            <ArrowRight size={16} className="arrow" />
          </Link>
        </section>
      </Reveal>
    </Page>
  )
}
