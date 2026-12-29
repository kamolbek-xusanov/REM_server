import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, X } from 'lucide-react'
import { useT } from '../i18n'
import { useAuth } from '../store/auth'
import { useCategories } from '../hooks'
import { propertyService } from '../services'
import { imageUrl, onImgError } from '../lib/api'
import { CITIES, catName, cityName, sortedImages } from '../lib/format'
import { CURRENCIES, useCurrency } from '../store/currency'
import { LocationPicker } from '../components/MapView'
import { ConfirmModal, ErrorState, Field, FullSpinner, Page, Spinner, toast, useErrMsg } from '../components/ui'

const OK = ['image/jpeg', 'image/png', 'image/webp']
const MAX_IMAGES = 10 // the server allows the same number
const Section = ({ n, title, children }) => (
  <section className="card p-6">
    <h2 className="mb-5 flex items-center gap-3 text-lg font-bold">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-gold-500 text-sm font-extrabold text-ink-900">
        {n}
      </span>
      {title}
    </h2>
    {children}
  </section>
)
export default function PropertyForm() {
  const { id } = useParams()
  const isEdit = !!id
  const t = useT()
  const nav = useNavigate()
  const qc = useQueryClient()
  const errMsg = useErrMsg()
  const user = useAuth((s) => s.user)
  const { data: cats = [] } = useCategories()
  const defCur = useCurrency((s) => s.cur)
  const [coords, setCoords] = useState(null)
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [delImg, setDelImg] = useState(null)
  const input = useRef(null)
  const req = t('v.req')
  const pos = z.coerce.number({ invalid_type_error: req }).positive(req)
  const count = z.preprocess(
    (v) => (v === '' || v == null || Number.isNaN(v) ? undefined : v),
    z.coerce.number().int(req).min(0, req).optional(),
  )
  const schema = z
    .object({
      title: z.string().trim().min(1, req),
      description: z.string().trim().min(1, req),
      address: z.string().trim().min(1, req),
      city: z.string().trim().min(1, req),
      price: pos,
      area: pos,
      rooms: count,
      bathrooms: count,
      listingType: z.enum(['SALE', 'RENT']),
      categoryId: pos.int(req),
      currency: z.enum(CURRENCIES),
    })
    .superRefine((v, ctx) => {
      if (cats.find((c) => c.id === v.categoryId)?.slug === 'yer') return
      ;['rooms', 'bathrooms'].forEach((k) => {
        if (!v[k] || v[k] < 1) ctx.addIssue({ code: 'custom', path: [k], message: req })
      })
    })
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { listingType: 'SALE', categoryId: '', currency: defCur },
  })
  const isLand = cats.find((c) => c.id === Number(watch('categoryId')))?.slug === 'yer'
  const q = useQuery({ queryKey: ['property-edit', id], queryFn: () => propertyService.get(id), enabled: isEdit })
  useEffect(() => {
    const p = q.data
    if (!p) return
    reset({
      title: p.title,
      description: p.description,
      address: p.address,
      city: p.city,
      price: Number(p.price),
      area: p.area,
      rooms: p.rooms || '',
      bathrooms: p.bathrooms || '',
      listingType: p.listingType,
      categoryId: p.categoryId,
      currency: p.currency,
    })
    setCoords(p.latitude != null && p.longitude != null ? { lat: p.latitude, lng: p.longitude } : null)
  }, [q.data, reset])
  if (isEdit && q.isLoading) return <FullSpinner />
  if (isEdit && q.isError)
    return (
      <div className="container-x py-16">
        <ErrorState error={q.error} onRetry={q.refetch} />
      </div>
    )
  if (isEdit && q.data.owner.id !== user.id) return <Navigate to="/dashboard/properties" replace />

  const addFiles = (list) => {
    const next = []
    Array.from(list).forEach((f) => {
      if (!OK.includes(f.type)) return toast('error', `${f.name}: ${t('p.badType')}`)
      if (f.size > 5 * 1024 * 1024) return toast('error', `${f.name}: ${t('p.bigFile')}`)
      next.push({ key: Math.random().toString(36).slice(2), file: f, url: URL.createObjectURL(f), pct: 0 })
    })
    const free = Math.max(0, MAX_IMAGES - (isEdit ? q.data.images.length : 0) - files.length)
    next.splice(free).forEach((f, i) => {
      URL.revokeObjectURL(f.url)
      if (i === 0) toast('error', t('p.tooMany', { n: MAX_IMAGES }))
    })
    setFiles((s) => [...s, ...next])
  }
  const dropFile = (k) =>
    setFiles((s) => {
      const f = s.find((x) => x.key === k)
      if (f) URL.revokeObjectURL(f.url)
      return s.filter((x) => x.key !== k)
    })
  const removeExisting = async () => {
    try {
      await propertyService.removeImage(id, delImg.id)
      toast('success', t('p.imgDel'))
      qc.invalidateQueries({ queryKey: ['property-edit', id] })
    } catch (e) {
      toast('error', errMsg(e))
    }
    setDelImg(null)
  }
  const onSubmit = async (v) => {
    setBusy(true)
    try {
      const body = {
        ...v,
        rooms: v.rooms ?? 0,
        bathrooms: v.bathrooms ?? 0,
        latitude: coords ? coords.lat : null,
        longitude: coords ? coords.lng : null,
      }
      const saved = isEdit ? await propertyService.update(id, body) : await propertyService.create(body)
      let failed = 0
      for (const f of files) {
        try {
          await propertyService.addImage(saved.id, f.file, (pct) =>
            setFiles((s) => s.map((x) => (x.key === f.key ? { ...x, pct } : x))),
          )
        } catch {
          failed++
        }
      }
      qc.invalidateQueries({ queryKey: ['mine'] })
      qc.invalidateQueries({ queryKey: ['property'] })
      toast('success', t(isEdit ? 'p.updated' : 'p.created'))
      if (failed) toast('warn', t('p.partial', { n: failed }))
      nav('/dashboard/properties')
    } catch (e) {
      toast('error', errMsg(e))
      setBusy(false)
    }
  }
  const E = (k) => errors[k]?.message
  return (
    <Page className="container-x max-w-3xl py-10">
      <h1 className="mb-2 text-4xl font-bold">{t(isEdit ? 'p.editT' : 'p.createT')}</h1>
      <p className="mb-8 text-sm text-slate2-500">{t('p.note')}</p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Section n="1" title={t('p.s1')}>
          <div className="space-y-4">
            <Field label={t('p.title')} error={E('title')}>
              <input className="input" {...register('title')} />
            </Field>
            <Field label={t('p.desc')} error={E('description')}>
              <textarea rows={5} className="input resize-none" {...register('description')} />
            </Field>
          </div>
        </Section>
        <Section n="2" title={t('p.s2')}>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Field className="col-span-2 sm:col-span-1" label={t('p.listing')} error={E('listingType')}>
              <select className="input" {...register('listingType')}>
                <option value="SALE">{t('type.SALE')}</option>
                <option value="RENT">{t('type.RENT')}</option>
              </select>
            </Field>
            <Field className="col-span-2 sm:col-span-1" label={t('p.category')} error={E('categoryId')}>
              <select className="input" {...register('categoryId')}>
                <option value="">{t('p.pick')}</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {catName(c, t)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('p.price')} error={E('price')}>
              <input type="number" step="0.01" min="0" className="input" {...register('price')} />
            </Field>
            <Field label={t('p.currency')} error={E('currency')}>
              <select className="input" {...register('currency')}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field className="col-span-2 sm:col-span-1" label={t('p.area')} error={E('area')}>
              <input type="number" step="any" min="0" className="input" {...register('area')} />
            </Field>
            <Field label={`${t('p.rooms')}${isLand ? ` (${t('p.optional')})` : ''}`} error={E('rooms')}>
              <input type="number" min="0" className="input" {...register('rooms')} />
            </Field>
            <Field label={`${t('p.baths')}${isLand ? ` (${t('p.optional')})` : ''}`} error={E('bathrooms')}>
              <input type="number" min="0" className="input" {...register('bathrooms')} />
            </Field>
          </div>
        </Section>
        <Section n="3" title={t('p.s3')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('p.city')} error={E('city')}>
              <input className="input" list="uz-cities" autoComplete="off" {...register('city')} />
              <datalist id="uz-cities">
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {cityName(c, t)}
                  </option>
                ))}
              </datalist>
            </Field>
            <Field label={t('p.address')} error={E('address')}>
              <input className="input" {...register('address')} />
            </Field>
          </div>
          <div className="mt-5">
            <span className="label">{t('p.pin')}</span>
            <LocationPicker value={coords} onChange={setCoords} city={watch('city')} />
          </div>
        </Section>
        <Section n="4" title={t('p.s4')}>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              addFiles(e.dataTransfer.files)
            }}
            onClick={() => input.current.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && input.current.click()}
            className="flex cursor-pointer flex-col items-center gap-2 rounded-xl2 border-2 border-dashed border-ivory-200 px-6 py-10 text-center transition hover:border-wine-600 hover:bg-wine-600/5"
          >
            <ImagePlus className="text-accent" size={28} />
            <p className="font-semibold">{t('p.drop')}</p>
            <p className="text-xs text-slate2-500">{t('p.limits')}</p>
            <input
              ref={input}
              type="file"
              accept={OK.join(',')}
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>
          {(isEdit || files.length > 0) && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {isEdit &&
                sortedImages(q.data).map((im) => (
                  <div key={im.id} className="group relative aspect-square overflow-hidden rounded-xl bg-ink-800">
                    <img onError={onImgError} src={imageUrl(im.url)} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setDelImg(im)}
                      aria-label={t('c.delete')}
                      className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white shadow-soft"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              {files.map((f) => (
                <div key={f.key} className="relative aspect-square overflow-hidden rounded-xl bg-ink-800">
                  <img src={f.url} alt="" className="h-full w-full object-cover" />
                  {busy ? (
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/30">
                      <div className="h-full bg-gold-400 transition-all" style={{ width: f.pct + '%' }} />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => dropFile(f.key)}
                      aria-label={t('c.delete')}
                      className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white shadow-soft"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Section>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={() => nav(-1)} disabled={busy}>
            {t('c.cancel')}
          </button>
          <button className="btn-wine min-w-32" disabled={busy}>
            {busy && <Spinner size={16} />}
            {t('c.save')}
          </button>
        </div>
      </form>
      <ConfirmModal
        open={!!delImg}
        title={t('c.delete')}
        text={t('u.delD')}
        onClose={() => setDelImg(null)}
        onConfirm={removeExisting}
      />
    </Page>
  )
}
