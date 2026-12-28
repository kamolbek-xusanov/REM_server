import { useRef, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCheck,
  Heart,
  Home,
  Inbox,
  LayoutDashboard,
  Mail,
  MailOpen,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import { useT, useLang } from '../i18n'
import { useAuth } from '../store/auth'
import { useFavorites, useMoney, useUnread } from '../hooks'
import { authService, inquiryService, propertyService } from '../services'
import { imageUrl, onImgError } from '../lib/api'
import { telHref } from '../lib/safe-url'
import { cityName, fmtDate, sortedImages } from '../lib/format'
import {
  Avatar,
  ConfirmModal,
  Empty,
  ErrorState,
  Field,
  Page,
  Pagination,
  Skeleton,
  Spinner,
  StatusBadge,
  toast,
  useErrMsg,
} from '../components/ui'
import PropertyCard, { CardSkeleton, NoPhoto } from '../components/PropertyCard'

const Stat = ({ icon: I, label, value, to }) => {
  const body = (
    <>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-wine-600/10 text-accent">
        <I size={22} />
      </span>
      <div>
        <p className="font-serif text-3xl font-bold leading-none">{value ?? '—'}</p>
        <p className="mt-1 text-xs font-semibold text-slate2-500">{label}</p>
      </div>
    </>
  )
  const cls = 'card flex items-center gap-4 p-5'
  return to ? (
    <Link to={to} className={`${cls} transition duration-200 hover:-translate-y-1 hover:shadow-lift`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}
function Row({ p, actions }) {
  const t = useT()
  const fmt = useMoney()
  const img = sortedImages(p)[0]
  return (
    <div className="card flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap">
      <Link to={`/properties/${p.id}`} className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-ink-800">
        {img ? (
          <img onError={onImgError} src={imageUrl(img.url)} alt="" className="h-full w-full object-cover" />
        ) : (
          <NoPhoto className="h-full w-full" tone={p.id} />
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <Link to={`/properties/${p.id}`} className="link-u block truncate">
          {p.title}
        </Link>
        <p className="truncate text-sm text-slate2-500">
          {cityName(p.city, t)} · {fmt(p)}
        </p>
      </div>
      <StatusBadge status={p.status} />
      {actions}
    </div>
  )
}
function Overview() {
  const t = useT()
  const user = useAuth((s) => s.user)
  const fav = useFavorites()
  const unread = useUnread()
  const mine = useQuery({ queryKey: ['mine', 'recent'], queryFn: () => propertyService.mine({ limit: 3 }) })
  const received = useQuery({ queryKey: ['inquiries', 'received'], queryFn: inquiryService.received })
  const items = mine.data?.items || []
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold">
        {t('u.hello')}, {user.fullName}
      </h1>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat icon={Building2} label={t('u.total')} value={mine.data?.total} to="/dashboard/properties" />
        <Stat icon={Heart} label={t('u.favs')} value={fav.list?.length} to="/dashboard/favorites" />
        <Stat icon={Inbox} label={t('u.received')} value={received.data?.length} to="/dashboard/messages" />
        <Stat icon={MailOpen} label={t('u.unread')} value={unread} to="/dashboard/messages" />
      </div>
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl font-bold">{t('u.recent')}</h2>
          <Link to="/dashboard/properties/new" className="btn-wine btn-nav !py-2.5">
            <Plus size={16} />
            {t('nav.add')}
          </Link>
        </div>
        <div className="space-y-3">
          {mine.isLoading && <Skeleton className="h-20" />}
          {items.map((p) => (
            <Row key={p.id} p={p} />
          ))}
          {mine.data && !items.length && <Empty icon={Home} title={t('u.noProps')} sub={t('u.noPropsD')} />}
        </div>
      </div>
    </div>
  )
}
function MyProperties() {
  const t = useT()
  const qc = useQueryClient()
  const errMsg = useErrMsg()
  const [page, setPage] = useState(1)
  const [del, setDel] = useState(null)
  const q = useQuery({ queryKey: ['mine', page], queryFn: () => propertyService.mine({ page, limit: 8 }) })
  const m = useMutation({
    mutationFn: (id) => propertyService.remove(id),
    onSuccess: () => {
      toast('success', t('u.deleted'))
      setDel(null)
      qc.invalidateQueries({ queryKey: ['mine'] })
    },
    onError: (e) => toast('error', errMsg(e)),
  })
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold">{t('u.props')}</h1>
        <Link to="/dashboard/properties/new" className="btn-wine btn-nav !py-2.5">
          <Plus size={16} />
          {t('nav.add')}
        </Link>
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : q.isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : !q.data.items.length ? (
        <Empty icon={Home} title={t('u.noProps')} sub={t('u.noPropsD')}>
          <Link to="/dashboard/properties/new" className="btn-wine btn-nav">
            {t('nav.add')}
            <ArrowRight size={16} className="arrow" />
          </Link>
        </Empty>
      ) : (
        <>
          <div className="space-y-3">
            {q.data.items.map((p) => (
              <Row
                key={p.id}
                p={p}
                actions={
                  <div className="flex gap-2">
                    <Link
                      to={`/dashboard/properties/${p.id}/edit`}
                      className="btn-ghost !p-2.5"
                      aria-label={t('c.edit')}
                    >
                      <Pencil size={16} />
                    </Link>
                    <button
                      className="btn-ghost !p-2.5 !text-badfg hover:!bg-bad hover:!text-white"
                      onClick={() => setDel(p)}
                      aria-label={t('c.delete')}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                }
              />
            ))}
          </div>
          <Pagination page={q.data.page} totalPages={q.data.totalPages} onChange={setPage} />
        </>
      )}
      <ConfirmModal
        open={!!del}
        title={t('u.delT')}
        text={`${del?.title ?? ''} — ${t('u.delD')}`}
        loading={m.isPending}
        onClose={() => setDel(null)}
        onConfirm={() => m.mutate(del.id)}
      />
    </div>
  )
}
function Favorites() {
  const t = useT()
  const f = useFavorites()
  return (
    <div className="space-y-5">
      <h1 className="text-4xl font-bold">{t('u.favs')}</h1>
      {f.isError ? (
        <ErrorState onRetry={f.refetch} />
      ) : f.isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 2xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : !f.list?.length ? (
        <Empty icon={Heart} title={t('u.noFavs')} sub={t('u.noFavsD')}>
          <Link to="/properties" className="btn-dark btn-nav">
            {t('nav.listings')}
            <ArrowRight size={16} className="arrow" />
          </Link>
        </Empty>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 2xl:grid-cols-3">
          {f.list.map((x, i) => (
            <PropertyCard key={x.id} p={x.property} i={i} />
          ))}
        </div>
      )}
    </div>
  )
}
function Messages() {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const qc = useQueryClient()
  const errMsg = useErrMsg()
  const [tab, setTab] = useState('received')
  const rec = useQuery({ queryKey: ['inquiries', 'received'], queryFn: inquiryService.received })
  const sent = useQuery({ queryKey: ['inquiries'], queryFn: inquiryService.mine })
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['inquiries', 'received'] })
    qc.invalidateQueries({ queryKey: ['unread'] })
  }
  const read = useMutation({
    mutationFn: inquiryService.markRead,
    onSuccess: refresh,
    onError: (e) => toast('error', errMsg(e)),
  })
  const readAll = useMutation({
    mutationFn: inquiryService.markAllRead,
    onSuccess: refresh,
    onError: (e) => toast('error', errMsg(e)),
  })
  const unread = (rec.data || []).filter((i) => !i.readAt).length
  const q = tab === 'received' ? rec : sent
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-bold">{t('nav.messages')}</h1>
        {tab === 'received' && unread > 0 && (
          <button className="btn-ghost" onClick={() => readAll.mutate()} disabled={readAll.isPending}>
            <CheckCheck size={16} />
            {t('u.readAll')}
          </button>
        )}
      </div>
      <div className="flex w-fit rounded-xl bg-ivory-100 p-1">
        {[
          ['received', 'u.received'],
          ['sent', 'u.inq'],
        ].map(([v, k]) => (
          <button
            key={v}
            onClick={() => setTab(v)}
            aria-pressed={tab === v}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition ${tab === v ? 'bg-wine-600 text-white' : 'text-slate2-700 hover:text-accent'}`}
          >
            {t(k)}
            {v === 'received' && unread > 0 && (
              <span className="ml-2 rounded-full bg-gold-400 px-2 py-0.5 text-[11px] text-ink-900">{unread}</span>
            )}
          </button>
        ))}
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : q.isLoading ? (
        <Skeleton className="h-24" />
      ) : !q.data.length ? (
        <Empty
          icon={MessageCircle}
          title={t(tab === 'received' ? 'u.noRec' : 'u.noInq')}
          sub={t(tab === 'received' ? 'u.noRecD' : 'u.noInqD')}
        />
      ) : (
        <div className="space-y-3">
          {q.data.map((i) => (
            <div
              key={i.id}
              className={`card p-5 ${tab === 'received' && !i.readAt ? 'border-l-4 border-wine-600' : ''}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {tab === 'received' && <Avatar user={i.sender} size={44} />}
                  <div className="min-w-0">
                    {tab === 'received' && <p className="truncate font-bold">{i.sender.fullName}</p>}
                    <Link to={`/properties/${i.property.id}`} className="link-u block truncate text-sm">
                      {i.property.title}
                    </Link>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate2-500">{fmtDate(i.createdAt, lang)}</span>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate2-700">{i.message}</p>
              {tab === 'received' ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {(i.phone || i.sender.phone) && (
                    <a href={telHref(i.phone || i.sender.phone) || undefined} className="btn-dark !py-2">
                      <Phone size={15} />
                      {i.phone || i.sender.phone}
                    </a>
                  )}
                  <a href={`mailto:${i.sender.email}`} className="btn-ghost !py-2">
                    <Mail size={15} />
                    {t('u.email')}
                  </a>
                  {!i.readAt && (
                    <button className="btn-ghost !py-2" onClick={() => read.mutate(i.id)} disabled={read.isPending}>
                      <MailOpen size={15} />
                      {t('u.markRead')}
                    </button>
                  )}
                </div>
              ) : (
                i.phone && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate2-500">
                    <Phone size={13} />
                    {i.phone}
                  </p>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
const AVATAR_OK = ['image/jpeg', 'image/png', 'image/webp']
function AvatarUploader() {
  const t = useT()
  const { user, setUser } = useAuth()
  const errMsg = useErrMsg()
  const input = useRef(null)
  const [pct, setPct] = useState(null)
  const [preview, setPreview] = useState(null)
  const [drag, setDrag] = useState(false)
  const upload = async (file) => {
    if (!file) return
    if (!AVATAR_OK.includes(file.type)) return toast('error', t('p.badType'))
    if (file.size > 3 * 1024 * 1024) return toast('error', t('u.bigAvatar'))
    const url = URL.createObjectURL(file)
    setPreview(url)
    setPct(0)
    try {
      setUser(await authService.uploadAvatar(file, setPct))
      toast('success', t('u.avatarSaved'))
    } catch (e) {
      toast('error', errMsg(e))
    }
    URL.revokeObjectURL(url)
    setPreview(null)
    setPct(null)
  }
  const remove = async () => {
    try {
      setUser(await authService.removeAvatar())
      toast('success', t('u.avatarRemoved'))
    } catch (e) {
      toast('error', errMsg(e))
    }
  }
  return (
    <div
      className={`card flex flex-wrap items-center gap-5 p-6 transition ${drag ? 'ring-2 ring-wine-600' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDrag(true)
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDrag(false)
        upload(e.dataTransfer.files[0])
      }}
    >
      <div className="relative">
        {preview ? (
          <img src={preview} alt="" className="h-24 w-24 rounded-full object-cover ring-2 ring-gold-400/60" />
        ) : (
          <Avatar user={user} size={96} />
        )}
        {pct !== null && (
          <span className="absolute inset-0 grid place-items-center rounded-full bg-ink-950/60 text-sm font-bold text-white">
            {pct}%
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-bold">{t('u.photo')}</p>
        <p className="text-xs text-slate2-500">{t('u.photoHint')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-wine" onClick={() => input.current.click()} disabled={pct !== null}>
            {pct !== null ? <Spinner size={16} /> : <Camera size={16} />}
            {t('u.upload')}
          </button>
          {user.avatarUrl && (
            <button
              type="button"
              className="btn-ghost !text-badfg hover:!bg-bad hover:!text-white"
              onClick={remove}
              disabled={pct !== null}
            >
              <Trash2 size={16} />
              {t('c.delete')}
            </button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept={AVATAR_OK.join(',')}
          hidden
          onChange={(e) => {
            upload(e.target.files[0])
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
function Profile() {
  const t = useT()
  const { user, setUser } = useAuth()
  const errMsg = useErrMsg()
  const schema = z.object({
    fullName: z.string().trim().min(1, t('v.req')),
    phone: z.string().trim().min(1, t('v.req')),
  })
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { fullName: user.fullName, phone: user.phone || '' } })
  const onSubmit = async (v) => {
    try {
      setUser(await authService.updateMe(v))
      toast('success', t('u.saved'))
    } catch (e) {
      toast('error', errMsg(e))
    }
  }
  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-4xl font-bold">{t('u.prof')}</h1>
      <AvatarUploader />
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6" noValidate>
        <Field label={t('a.email')}>
          <input className="input !bg-ivory-100" value={user.email} disabled readOnly />
        </Field>
        <Field label={t('a.name')} error={errors.fullName?.message}>
          <input className="input" autoComplete="name" {...register('fullName')} />
        </Field>
        <Field label={t('a.phone')} error={errors.phone?.message}>
          <input className="input" inputMode="tel" autoComplete="tel" {...register('phone')} />
        </Field>
        <button className="btn-wine" disabled={isSubmitting}>
          {isSubmitting && <Spinner size={16} />}
          {t('c.save')}
        </button>
      </form>
    </div>
  )
}
export default function Dashboard() {
  const t = useT()
  const unread = useUnread()
  const links = [
    ['', LayoutDashboard, 'u.over'],
    ['properties', Building2, 'u.props'],
    ['favorites', Heart, 'u.favs'],
    ['messages', MessageCircle, 'nav.messages'],
    ['profile', User, 'u.prof'],
  ]
  return (
    <Page className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="dashboard">
        {links.map(([to, I, k]) => (
          <NavLink
            key={to}
            to={`/dashboard/${to}`}
            end
            className={({ isActive }) =>
              `flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold transition duration-200 ${isActive ? 'border-wine-600 bg-wine-600 text-white shadow-wine' : 'border-ivory-200 bg-paper hover:-translate-y-0.5 hover:border-wine-600 hover:text-accent'}`
            }
          >
            <I size={16} />
            {t(k)}
            {to === 'messages' && unread > 0 && (
              <span className="rounded-full bg-gold-400 px-1.5 text-[11px] font-extrabold text-ink-900">{unread}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0">
        <Routes>
          <Route index element={<Overview />} />
          <Route path="properties" element={<MyProperties />} />
          <Route path="favorites" element={<Favorites />} />
          <Route path="messages" element={<Messages />} />
          <Route path="inquiries" element={<Messages />} />
          <Route path="profile" element={<Profile />} />
        </Routes>
      </div>
    </Page>
  )
}
