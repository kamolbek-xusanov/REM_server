import { useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { LayoutDashboard, ListChecks, Users, Check, X, ExternalLink, Search, ArrowLeft } from 'lucide-react'
import { useT, useLang, LANGS } from '../i18n'
import { adminService } from '../services'
import { imageUrl, onImgError } from '../lib/api'
import { fmtDate, money, sortedImages } from '../lib/format'
import { Empty, ErrorState, Page, Pagination, Skeleton, Spinner, StatusBadge, toast, useErrMsg } from '../components/ui'
import { Logo } from '../components/art'
import { NoPhoto } from '../components/PropertyCard'

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED']
const COLORS = { PENDING: 'rgb(var(--warnfg))', APPROVED: 'rgb(var(--okfg))', REJECTED: 'rgb(var(--badfg))' }

function Overview() {
  const t = useT()
  const counts = useQueries({
    queries: STATUSES.map((s) => ({
      queryKey: ['admin', 'count', s],
      queryFn: () => adminService.properties({ status: s, limit: 1 }),
    })),
  })
  const users = useQuery({ queryKey: ['admin', 'users'], queryFn: adminService.users })
  const data = STATUSES.map((s, i) => ({ name: t('st.' + s), key: s, value: counts[i].data?.total ?? 0 }))
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">{t('m.over')}</h1>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {data.map((d) => (
          <div key={d.key} className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wide" style={{ color: COLORS[d.key] }}>
              {d.name}
            </p>
            <p className="mt-1 text-3xl font-extrabold">{counts[STATUSES.indexOf(d.key)].isLoading ? '…' : d.value}</p>
          </div>
        ))}
        <div className="card p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-slate2-500">{t('m.users')}</p>
          <p className="mt-1 text-3xl font-extrabold">{users.data?.length ?? '…'}</p>
        </div>
      </div>
    </div>
  )
}
function AdminProperties() {
  const t = useT()
  const qc = useQueryClient()
  const errMsg = useErrMsg()
  const [status, setStatus] = useState('PENDING')
  const [page, setPage] = useState(1)
  const q = useQuery({
    queryKey: ['admin', 'props', status, page],
    queryFn: () => adminService.properties({ status, page, limit: 10 }),
  })
  const m = useMutation({
    mutationFn: ({ id, s }) => adminService.setStatus(id, s),
    onSuccess: () => {
      toast('success', t('m.updated'))
      qc.invalidateQueries({ queryKey: ['admin'] })
      qc.invalidateQueries({ queryKey: ['properties'] })
    },
    onError: (e) => toast('error', errMsg(e)),
  })
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">{t('m.props')}</h1>
      <div className="inline-flex rounded-xl bg-paper p-1 shadow-soft">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => {
              setStatus(s)
              setPage(1)
            }}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition ${status === s ? 'bg-ink-900 text-white' : 'text-slate2-700 hover:bg-ivory-100'}`}
          >
            {t('st.' + s)}
          </button>
        ))}
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : q.isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : !q.data.items.length ? (
        <Empty icon={ListChecks} title={t('m.noItems')} />
      ) : (
        <>
          <div className="space-y-3">
            {q.data.items.map((p) => {
              const img = sortedImages(p)[0]
              const busy = m.isPending && m.variables.id === p.id
              return (
                <div key={p.id} className="card flex flex-wrap items-center gap-4 p-3 lg:flex-nowrap">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-ink-800">
                    {img ? (
                      <img onError={onImgError} src={imageUrl(img.url)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <NoPhoto className="h-full w-full" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{p.title}</p>
                    <p className="truncate text-sm text-slate2-500">
                      {p.city} · {money(p, t)}
                    </p>
                    <p className="truncate text-xs text-slate2-400">
                      {p.owner.fullName} · {p.owner.email}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                  <div className="flex gap-2">
                    <Link
                      to={`/properties/${p.id}`}
                      target="_blank"
                      className="btn-ghost !p-2.5"
                      aria-label={t('c.view')}
                    >
                      <ExternalLink size={16} />
                    </Link>
                    <button
                      className="btn !px-3 !py-2.5 bg-ok text-white hover:opacity-90"
                      disabled={busy || p.status === 'APPROVED'}
                      onClick={() => m.mutate({ id: p.id, s: 'APPROVED' })}
                    >
                      {busy ? <Spinner size={14} /> : <Check size={16} />}
                      <span className="hidden sm:inline">{t('m.approve')}</span>
                    </button>
                    <button
                      className="btn !px-3 !py-2.5 bg-bad text-white hover:opacity-90"
                      disabled={busy || p.status === 'REJECTED'}
                      onClick={() => m.mutate({ id: p.id, s: 'REJECTED' })}
                    >
                      <X size={16} />
                      <span className="hidden sm:inline">{t('m.reject')}</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
          <Pagination page={q.data.page} totalPages={q.data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  )
}
function AdminUsers() {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const [s, setS] = useState('')
  const q = useQuery({ queryKey: ['admin', 'users'], queryFn: adminService.users })
  const list = (q.data || []).filter((u) => (u.fullName + u.email).toLowerCase().includes(s.toLowerCase()))
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">{t('m.users')}</h1>
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate2-400" />
        <input className="input pl-10" value={s} onChange={(e) => setS(e.target.value)} placeholder={t('m.search')} />
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : q.isLoading ? (
        <Skeleton className="h-40" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="border-b border-ivory-100 text-xs uppercase text-slate2-500">
              <tr>
                <th className="p-4">{t('a.name')}</th>
                <th className="p-4">{t('a.phone')}</th>
                <th className="p-4">{t('m.role')}</th>
                <th className="p-4">{t('m.joined')}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id} className="border-b border-ivory-100 last:border-0">
                  <td className="p-4">
                    <p className="font-bold">{u.fullName}</p>
                    <p className="text-xs text-slate2-500">{u.email}</p>
                  </td>
                  <td className="p-4">{u.phone || '—'}</td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${u.role === 'ADMIN' ? 'bg-gold-500/20 text-gold-600' : 'bg-ivory-100 text-slate2-700'}`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4">{fmtDate(u.createdAt, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length && <p className="p-8 text-center text-sm text-slate2-500">{t('m.noItems')}</p>}
        </div>
      )}
    </div>
  )
}
export default function Admin() {
  const t = useT()
  const { lang, setLang } = useLang()
  const links = [
    ['', LayoutDashboard, 'm.over'],
    ['properties', ListChecks, 'm.props'],
    ['users', Users, 'm.users'],
  ]
  return (
    <div className="min-h-screen bg-ivory lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="bg-ink-900 text-white lg:sticky lg:top-0 lg:h-screen">
        <div className="flex items-center justify-between gap-3 p-4 lg:flex-col lg:items-start lg:gap-6 lg:p-5">
          <Link to="/" className="flex items-center gap-2">
            <Logo width={110} />
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase">Admin</span>
          </Link>
          <select
            aria-label="language"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="rounded-lg border border-white/10 bg-ink-800 px-2 py-1.5 text-xs font-bold"
          >
            {LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
          {links.map(([to, I, k]) => (
            <NavLink
              key={to}
              to={`/admin/${to}`}
              end
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-gold-500 text-ink-900' : 'text-white/70 hover:bg-white/5 hover:text-white'}`
              }
            >
              <I size={17} />
              {t(k)}
            </NavLink>
          ))}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white/50 hover:text-white lg:mt-6"
          >
            <ArrowLeft size={17} />
            {t('m.site')}
          </Link>
        </nav>
      </aside>
      <Page className="min-w-0 p-4 sm:p-8">
        <Routes>
          <Route index element={<Overview />} />
          <Route path="properties" element={<AdminProperties />} />
          <Route path="users" element={<AdminUsers />} />
        </Routes>
      </Page>
    </div>
  )
}
