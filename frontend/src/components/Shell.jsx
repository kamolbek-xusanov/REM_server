import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Bell,
  Briefcase,
  Compass,
  Heart,
  Home,
  LogOut,
  MapPin,
  Menu as MenuIcon,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react'
import { useT } from '../i18n'
import { useAuth } from '../store/auth'
import { useCategories, usePricePresets, useUnread } from '../hooks'
import { CITIES, catName, cityName } from '../lib/format'
import { Avatar, Menu } from './ui'
import { Logo } from './art'
import Switchers from './Switchers'
import ThemeToggle from './ThemeToggle'
import Footer from './Footer'

const NAV = [
  ['/', Compass, 'nav.discover', true],
  ['/properties', Home, 'nav.properties'],
  ['/map', MapPin, 'nav.map'],
  ['/dashboard/favorites', Heart, 'nav.saved'],
  ['/dashboard/messages', MessageCircle, 'nav.messages'],
  ['/dashboard/properties', Briefcase, 'nav.myListings'],
]

function SidebarBody({ onNavigate }) {
  const t = useT()
  const { user, logout } = useAuth()
  const unread = useUnread()
  const nav = useNavigate()
  const items = user?.role === 'ADMIN' ? [...NAV, ['/admin', Shield, 'nav.admin']] : NAV
  const out = () => {
    logout()
    onNavigate?.()
    nav('/')
  }
  return (
    <div className="flex h-full flex-col bg-ink-900 bg-[radial-gradient(600px_300px_at_0%_0%,rgba(217,165,102,.12),transparent)] text-cream">
      <Link to="/" onClick={onNavigate} className="px-6 pb-3 pt-6" aria-label="Home">
        <Logo width={160} />
      </Link>
      {onNavigate && (
        <div className="px-4 pb-2">
          <Link to="/dashboard/properties/new" onClick={onNavigate} className="btn-sand btn-nav w-full">
            <Plus size={17} />
            {t('nav.add')}
          </Link>
        </div>
      )}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="main">
        {items.map(([to, I, k, end]) => (
          <NavLink
            key={to}
            to={to}
            end={end || to === '/dashboard/properties'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 font-serif text-lg font-semibold transition duration-200 ${isActive ? 'bg-wine-600 text-white shadow-wine' : 'text-cream/85 hover:translate-x-1 hover:bg-white/10 hover:text-white'}`
            }
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 transition group-hover:bg-gold-400 group-hover:text-ink-900">
              <I size={17} />
            </span>
            <span className="flex-1">{t(k)}</span>
            {to === '/dashboard/messages' && unread > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold-400 px-1.5 font-sans text-[11px] font-extrabold text-ink-900">
                {unread}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="flex flex-wrap items-center justify-center gap-2 border-t border-white/10 p-3 lg:hidden">
        <Switchers align="left" />
      </div>
      <div className="border-t border-white/10 p-4">
        {user ? (
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard/profile"
              onClick={onNavigate}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 transition hover:bg-white/10"
            >
              <Avatar user={user} size={42} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">{user.fullName}</span>
                <span className="block truncate text-xs text-cream/70">{t('role.' + user.role)}</span>
              </span>
            </Link>
            <button
              onClick={out}
              aria-label={t('nav.logout')}
              title={t('nav.logout')}
              className="grid h-10 w-10 place-items-center rounded-full text-cream/80 transition hover:bg-wine-600 hover:text-white"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Link to="/login" onClick={onNavigate} className="btn-sand btn-nav !px-3 !py-2.5">
              {t('nav.login')}
            </Link>
            <Link
              to="/register"
              onClick={onNavigate}
              className="btn border border-white/25 !px-3 !py-2.5 text-cream hover:bg-white/10"
            >
              {t('nav.register')}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

function useListFilters() {
  const [sp, setSp] = useSearchParams()
  const patch = (obj) => {
    const n = new URLSearchParams(sp)
    Object.entries(obj).forEach(([k, v]) => (v === '' || v == null ? n.delete(k) : n.set(k, String(v))))
    n.delete('page')
    setSp(n, { replace: true })
  }
  return [sp, patch]
}

function TopSearch() {
  const t = useT()
  const [sp, patch] = useListFilters()
  const { data: cats = [] } = useCategories()
  const presets = usePricePresets(sp.get('type') === 'RENT' ? 'RENT' : 'SALE')
  const urlQ = sp.get('q') || ''
  const [q, setQ] = useState(urlQ)
  useEffect(() => setQ(urlQ), [urlQ])
  const price =
    presets.options.find((o) => {
      const p = presets.toParams(o.value)
      return (
        String(p.minPrice ?? '') === (sp.get('minPrice') || '') &&
        String(p.maxPrice ?? '') === (sp.get('maxPrice') || '') &&
        (sp.get('priceCurrency') || presets.cur) === presets.cur
      )
    })?.value ?? ''
  const sel =
    'h-full max-w-36 cursor-pointer truncate rounded-full bg-transparent px-3 text-sm font-semibold outline-none transition hover:bg-ivory-100 focus:bg-ivory-100'
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        patch({ q: q.trim() })
      }}
      role="search"
      className="flex h-12 min-w-0 flex-1 items-center gap-1 rounded-full border border-ivory-200 bg-paper pl-4 pr-1.5 shadow-soft transition focus-within:border-wine-600 focus-within:ring-4 focus-within:ring-wine-600/15 lg:max-w-3xl"
    >
      <Search size={18} className="shrink-0 text-slate2-500" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('top.searchPh')}
        aria-label={t('c.search')}
        className="min-w-0 flex-1 bg-transparent px-2 text-sm font-medium outline-none placeholder:text-slate2-400"
      />
      <select
        aria-label={t('h.city')}
        value={sp.get('city') || ''}
        onChange={(e) => patch({ city: e.target.value })}
        className={`${sel} hidden xl:block`}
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
        value={sp.get('category') || ''}
        onChange={(e) => patch({ category: e.target.value })}
        className={`${sel} hidden xl:block`}
      >
        <option value="">{t('top.anyType')}</option>
        {cats.map((c) => (
          <option key={c.id} value={c.slug}>
            {catName(c, t)}
          </option>
        ))}
      </select>
      <select
        aria-label={t('h.maxPrice')}
        value={price}
        onChange={(e) => patch({ minPrice: '', maxPrice: '', priceCurrency: '', ...presets.toParams(e.target.value) })}
        className={`${sel} hidden 2xl:block`}
      >
        <option value="">{t('top.anyPrice')}</option>
        {presets.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <button aria-label={t('c.search')} className="btn-dark btn-nav !h-9 !w-9 shrink-0 !rounded-full !p-0">
        <ArrowRight size={17} className="arrow" />
      </button>
    </form>
  )
}

function Topbar({ onMenu }) {
  const onList = useLocation().pathname === '/properties'
  const t = useT()
  const { user, logout } = useAuth()
  const unread = useUnread()
  const nav = useNavigate()
  return (
    <header className="sticky top-0 z-30 border-b border-ivory-200/70 bg-ivory/85 backdrop-blur-md">
      <div className="flex items-center gap-2 px-3 py-3 sm:gap-3 sm:px-6 lg:px-8">
        <button onClick={onMenu} aria-label={t('top.menu')} className="icon-btn lg:hidden">
          <MenuIcon size={19} />
        </button>
        <Link to="/" className="shrink-0 lg:hidden" aria-label="Home">
          <Logo variant="mark" chip width={44} />
        </Link>
        <p className="hidden shrink-0 border-r border-ivory-200 pr-5 font-serif text-lg font-semibold text-slate2-700 2xl:block">
          {t('top.tag')}
        </p>
        {onList && (
          <div className="hidden min-w-0 flex-1 md:flex">
            <TopSearch />
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Switchers className="max-[480px]:hidden" />
          {user && (
            <>
              <Link to="/dashboard/messages" className="icon-btn relative hidden sm:grid" aria-label={t('top.notif')}>
                <Bell size={18} />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-wine-600 px-1 text-[11px] font-extrabold text-white">
                    {unread}
                  </span>
                )}
              </Link>
              <Link to="/dashboard/favorites" className="icon-btn hidden sm:grid" aria-label={t('nav.favorites')}>
                <Heart size={18} />
              </Link>
            </>
          )}
          <Link
            to="/dashboard/properties/new"
            className="btn-wine btn-nav !px-3 !py-2.5 md:!px-4"
            aria-label={t('nav.add')}
          >
            <Plus size={17} />
            <span className="hidden md:inline">{t('nav.add')}</span>
          </Link>
          {user ? (
            <Menu
              trigger={({ toggle, open }) => (
                <button
                  onClick={toggle}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-label={user.fullName}
                  className="rounded-full transition hover:scale-105"
                >
                  <Avatar user={user} size={40} />
                </button>
              )}
            >
              {({ close }) =>
                [
                  ['/dashboard/profile', User, 'u.prof'],
                  ['/dashboard', Settings, 'nav.dashboard'],
                  ...(user.role === 'ADMIN' ? [['/admin', Shield, 'nav.admin']] : []),
                ]
                  .map(([to, I, k]) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={close}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition hover:bg-wine-600 hover:text-white"
                    >
                      <I size={16} />
                      {t(k)}
                    </Link>
                  ))
                  .concat(
                    <button
                      key="out"
                      onClick={() => {
                        close()
                        logout()
                        nav('/')
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-badfg transition hover:bg-bad hover:text-white"
                    >
                      <LogOut size={16} />
                      {t('nav.logout')}
                    </button>,
                  )
              }
            </Menu>
          ) : (
            <Link to="/login" className="btn-wine btn-nav whitespace-nowrap !px-3 !py-2.5 sm:!px-4">
              {t('nav.login')}
            </Link>
          )}
        </div>
      </div>
      {onList && (
        <div className="px-3 pb-3 sm:px-6 md:hidden">
          <MobileSearch />
        </div>
      )}
    </header>
  )
}
function MobileSearch() {
  const t = useT()
  const [sp, patch] = useListFilters()
  const urlQ = sp.get('q') || ''
  const [q, setQ] = useState(urlQ)
  useEffect(() => setQ(urlQ), [urlQ])
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        patch({ q: q.trim() })
      }}
      className="flex h-11 items-center gap-2 rounded-full border border-ivory-200 bg-paper pl-4 pr-1.5 focus-within:border-wine-600"
    >
      <Search size={17} className="shrink-0 text-slate2-500" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('top.searchPh')}
        aria-label={t('c.search')}
        className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-slate2-400"
      />
      <button aria-label={t('c.search')} className="btn-dark !h-8 !w-8 !rounded-full !p-0">
        <ArrowRight size={16} />
      </button>
    </form>
  )
}

export default function Shell() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    window.scrollTo(0, 0)
    setOpen(false)
  }, [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])
  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarBody />
      </aside>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[55] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-ink-950/70" onClick={() => setOpen(false)} />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="absolute inset-y-0 left-0 w-72 max-w-[85vw]"
            >
              <button
                onClick={() => setOpen(false)}
                aria-label="close"
                className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-wine-600"
              >
                <X size={18} />
              </button>
              <SidebarBody onNavigate={() => setOpen(false)} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex min-h-screen min-w-0 flex-col">
        <Topbar onMenu={() => setOpen(true)} />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  )
}
