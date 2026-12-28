import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Maximize,
  BedDouble,
  Bath,
  Phone,
  X,
  Send,
  SearchX,
} from 'lucide-react'
import { useT, useLang } from '../i18n'
import { useAuth } from '../store/auth'
import { parseError, imageUrl, onImgError } from '../lib/api'
import { telHref } from '../lib/safe-url'
import { inquiryService, propertyService } from '../services'
import { catName, cityName, fmtDate, sortedImages } from '../lib/format'
import { useMoney } from '../hooks'
import { useCurrency } from '../store/currency'
import { Empty, ErrorState, Field, FullSpinner, Page, Reveal, Spinner, toast, useErrMsg } from '../components/ui'
import PropertyCard, { FavButton, NoPhoto } from '../components/PropertyCard'
import BackButton from '../components/BackButton'
import { PropertyMap } from '../components/MapView'
import { Avatar } from '../components/ui'

function Gallery({ images, title }) {
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const n = images.length
  const go = (d) => setI((i + d + n) % n)
  useEffect(() => {
    if (!open) return
    const h = (e) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })
  if (!n) return <NoPhoto className="aspect-[16/10] rounded-xl2" />
  const arrow =
    'absolute top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink-900 shadow-soft transition hover:bg-white'
  return (
    <div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl2 bg-ink-800">
        <AnimatePresence mode="wait">
          <motion.img
            key={i}
            onError={onImgError}
            src={imageUrl(images[i].url)}
            alt={images[i].altText || title}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => setOpen(true)}
            className="absolute inset-0 h-full w-full cursor-zoom-in object-cover"
          />
        </AnimatePresence>
        {n > 1 && (
          <>
            <button className={`${arrow} left-3`} onClick={() => go(-1)} aria-label="prev">
              <ChevronLeft size={20} />
            </button>
            <button className={`${arrow} right-3`} onClick={() => go(1)} aria-label="next">
              <ChevronRight size={20} />
            </button>
          </>
        )}
        <span className="absolute bottom-3 right-3 rounded-lg bg-ink-900/70 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
          {i + 1} / {n}
        </span>
      </div>
      {n > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((im, k) => (
            <button
              key={im.id}
              onClick={() => setI(k)}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${k === i ? 'border-gold-500' : 'border-transparent opacity-70 hover:opacity-100'}`}
            >
              <img onError={onImgError} src={imageUrl(im.url)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] grid place-items-center bg-ink-950/95 p-4"
            onClick={() => setOpen(false)}
          >
            <button
              className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white"
              aria-label="close"
            >
              <X />
            </button>
            {n > 1 && (
              <button
                className="absolute left-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white"
                onClick={(e) => {
                  e.stopPropagation()
                  go(-1)
                }}
                aria-label="prev"
              >
                <ChevronLeft />
              </button>
            )}
            <motion.img
              key={i}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              onError={onImgError}
              src={imageUrl(images[i].url)}
              alt={title}
              className="max-h-[88vh] max-w-full rounded-xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
            {n > 1 && (
              <button
                className="absolute right-4 mt-0 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white"
                style={{ top: '50%' }}
                onClick={(e) => {
                  e.stopPropagation()
                  go(1)
                }}
                aria-label="next"
              >
                <ChevronRight />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
function InquiryBox({ p }) {
  const t = useT()
  const user = useAuth((s) => s.user)
  const loc = useLocation()
  const errMsg = useErrMsg()
  const qc = useQueryClient()
  const schema = z.object({ message: z.string().trim().min(1, t('v.req')).max(1000), phone: z.string().optional() })
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { message: '', phone: user?.phone || '' } })
  const m = useMutation({
    mutationFn: (v) =>
      inquiryService.create(p.id, { message: v.message, ...(v.phone?.trim() && { phone: v.phone.trim() }) }),
    onSuccess: () => {
      toast('success', t('d.sent'))
      reset({ message: '', phone: user?.phone || '' })
      qc.invalidateQueries({ queryKey: ['inquiries'] })
    },
    onError: (e) => toast('error', errMsg(e)),
  })
  if (!user)
    return (
      <Link to="/login" state={{ from: loc.pathname }} className="btn-dark w-full">
        {t('d.needLogin')}
      </Link>
    )
  if (user.id === p.owner.id)
    return <p className="rounded-xl bg-ivory-100 p-3 text-center text-sm font-medium">{t('d.own')}</p>
  if (p.status !== 'APPROVED') return null
  return (
    <form onSubmit={handleSubmit((v) => m.mutate(v))} className="space-y-3" noValidate>
      <Field label={t('d.msg')} error={errors.message?.message}>
        <textarea rows={4} className="input resize-none" {...register('message')} />
      </Field>
      <Field label={t('a.phone')}>
        <input className="input" inputMode="tel" {...register('phone')} />
      </Field>
      <button className="btn-wine w-full" disabled={m.isPending}>
        {m.isPending ? <Spinner size={16} /> : <Send size={16} />}
        {t('d.send')}
      </button>
    </form>
  )
}
export default function PropertyDetails() {
  const { id } = useParams()
  const t = useT()
  const lang = useLang((s) => s.lang)
  const user = useAuth((s) => s.user)
  const fmt = useMoney()
  const cur = useCurrency((s) => s.cur)
  const q = useQuery({ queryKey: ['property', id, user?.id], queryFn: () => propertyService.get(id), retry: false })
  const p = q.data
  const sim = useQuery({
    queryKey: ['similar', p?.category?.slug],
    queryFn: () => propertyService.list({ category: p.category.slug, limit: 5 }),
    enabled: !!p,
  })
  if (q.isLoading) return <FullSpinner />
  if (q.isError)
    return (
      <div className="container-x py-20">
        {parseError(q.error).status === 404 ? (
          <Empty icon={SearchX} title={t('d.nf')} sub={t('d.nfD')}>
            <Link to="/properties" className="btn-dark btn-nav">
              {t('nav.listings')}
            </Link>
          </Empty>
        ) : (
          <ErrorState error={q.error} onRetry={q.refetch} />
        )}
      </div>
    )
  const specs = [
    [Maximize, t('d.area'), `${p.area} ${t('c.sqm')}`],
    ...(p.rooms > 0 ? [[BedDouble, t('c.rooms'), p.rooms]] : []),
    ...(p.bathrooms > 0 ? [[Bath, t('c.baths'), p.bathrooms]] : []),
  ]
  const related = (sim.data?.items || []).filter((x) => x.id !== p.id).slice(0, 4)
  return (
    <Page className="container-x py-4 sm:py-8">
      <div className="mb-4">
        <BackButton />
      </div>
      {p.status !== 'APPROVED' && (
        <div className="mb-4 rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm font-medium text-warnfg">
          {t('d.notApproved', { s: t('st.' + p.status) })}
        </div>
      )}
      <div className="grid gap-4 sm:gap-8 lg:grid-cols-[1fr_380px]">
        <div className="contents min-w-0 lg:block lg:space-y-8">
          <div className="order-first min-w-0 lg:order-none">
            <Gallery images={sortedImages(p)} title={p.title} />
          </div>
          <div className="card p-4 sm:p-6">
            <h2 className="mb-3 text-xl font-bold sm:mb-4 sm:text-2xl">{t('d.specs')}</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {specs.map(([I, l, v]) => (
                <div key={l} className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-ivory-100 text-accent">
                    <I size={18} />
                  </span>
                  <div>
                    <p className="text-xs text-slate2-500">{l}</p>
                    <p className="font-bold">{v}</p>
                  </div>
                </div>
              ))}
              {[
                [t('d.cat'), catName(p.category, t)],
                [t('d.type'), t('type.' + p.listingType)],
                [t('d.date'), fmtDate(p.createdAt, lang)],
              ].map(([l, v]) => (
                <div key={l}>
                  <p className="text-xs text-slate2-500">{l}</p>
                  <p className="font-bold">{v}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-4 sm:p-6">
            <h2 className="mb-2 text-xl font-bold sm:mb-3 sm:text-2xl">{t('d.desc')}</h2>
            <p className="whitespace-pre-line leading-relaxed text-slate2-700">{p.description}</p>
          </div>
          {p.latitude != null && p.longitude != null && (
            <div className="card p-4 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
                <h2 className="text-xl font-bold sm:text-2xl">{t('d.location')}</h2>
                <a
                  href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="link-u inline-flex items-center gap-1.5 text-sm"
                >
                  {t('d.openMap')}
                  <ExternalLink size={14} />
                </a>
              </div>
              <div className="h-56 overflow-hidden rounded-xl sm:h-72">
                <PropertyMap items={[p]} selectedId={p.id} className="h-full w-full" />
              </div>
            </div>
          )}
        </div>
        <aside className="order-first lg:sticky lg:top-24 lg:order-none lg:h-fit">
          <div className="card space-y-4 p-4 sm:space-y-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-serif text-3xl font-bold leading-none sm:text-4xl text-accent">{fmt(p)}</p>
                {p.currency !== cur && (
                  <p className="mt-1 text-xs font-semibold text-slate2-500">
                    {t('d.original')}: {fmt(p, { cur: p.currency })}
                  </p>
                )}
                <h1 className="mt-2 text-xl font-bold leading-tight sm:text-3xl">{p.title}</h1>
                <p className="mt-2 flex items-start gap-1.5 text-sm text-slate2-500">
                  <MapPin size={15} className="mt-0.5 shrink-0" />
                  {cityName(p.city, t)}, {p.address}
                </p>
              </div>
              {p.status === 'APPROVED' && <FavButton id={p.id} className="!bg-ivory-100 shrink-0" />}
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-ivory-100 p-3 sm:p-4">
              <Avatar user={p.owner} size={46} />
              <div className="min-w-0">
                <p className="text-xs text-slate2-500">{t('d.owner')}</p>
                <p className="truncate font-bold">{p.owner.fullName}</p>
                {p.owner.phone && (
                  <a
                    href={telHref(p.owner.phone) || undefined}
                    className="link-u mt-0.5 flex items-center gap-2 text-sm"
                  >
                    <Phone size={15} />
                    {p.owner.phone}
                  </a>
                )}
              </div>
            </div>
            <h2 className="font-sans text-sm font-bold">{t('d.contact')}</h2>
            <InquiryBox p={p} />
          </div>
        </aside>
      </div>
      {related.length > 0 && (
        <section className="mt-10 sm:mt-16">
          <Reveal>
            <h2 className="mb-4 text-2xl font-bold sm:mb-6 sm:text-3xl">{t('d.similar')}</h2>
          </Reveal>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {related.map((x, i) => (
              <PropertyCard key={x.id} p={x} i={i} />
            ))}
          </div>
        </section>
      )}
    </Page>
  )
}
