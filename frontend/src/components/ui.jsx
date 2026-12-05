import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { create } from 'zustand'
import { Loader2, SearchX, AlertTriangle, CheckCircle2, XCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import { useT } from '../i18n'
import { imageUrl, parseError } from '../lib/api'

const ease = [0.22, 1, 0.36, 1]
export const Page = ({ children, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, ease }}
    className={className}
  >
    {children}
  </motion.div>
)
export const Reveal = ({ children, delay = 0, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }}
    transition={{ duration: 0.55, delay, ease }}
    className={className}
  >
    {children}
  </motion.div>
)
export const Skeleton = ({ className = '' }) => <div className={`skeleton ${className}`} />
export const Spinner = ({ size = 20, className = '' }) => (
  <Loader2 size={size} className={`animate-spin ${className}`} />
)
export const FullSpinner = () => (
  <div className="grid min-h-[50vh] place-items-center">
    <Spinner size={32} className="text-accent" />
  </div>
)

export function useErrMsg() {
  const t = useT()
  return (e) => {
    const p = parseError(e)
    return p.network ? t('c.netErr') : p.messages[0] || t('c.err')
  }
}
export function Empty({ icon: Icon = SearchX, title, sub, children }) {
  return (
    <div className="card mx-auto flex max-w-md flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-ivory-100 text-gold-600">
        <Icon size={26} />
      </span>
      <h3 className="text-lg font-bold">{title}</h3>
      {sub && <p className="mt-1 text-sm text-slate2-500">{sub}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}
export function ErrorState({ error, onRetry }) {
  const t = useT()
  const msg = useErrMsg()
  return (
    <Empty icon={AlertTriangle} title={error ? msg(error) : t('c.err')}>
      {onRetry && (
        <button className="btn-dark" onClick={onRetry}>
          {t('c.retry')}
        </button>
      )}
    </Empty>
  )
}
const SC = { PENDING: 'bg-warn/10 text-warnfg', APPROVED: 'bg-ok/10 text-okfg', REJECTED: 'bg-bad/10 text-badfg' }
export function StatusBadge({ status }) {
  const t = useT()
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${SC[status]}`}>
      {t('st.' + status)}
    </span>
  )
}
export const Field = ({ label, error, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="label">{label}</span>
    {children}
    {error && <span className="mt-1 block text-xs font-medium text-badfg">{error}</span>}
  </label>
)
export function Pagination({ page, totalPages, onChange }) {
  const t = useT()
  if (!totalPages || totalPages <= 1) return null
  const nums = []
  for (let i = 1; i <= totalPages; i++) if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) nums.push(i)
  const out = []
  nums.forEach((n, k) => {
    if (k && n - nums[k - 1] > 1) out.push('…' + n)
    out.push(n)
  })
  const arrow =
    'grid h-10 w-10 place-items-center rounded-xl border border-ivory-200 bg-paper transition hover:border-wine-600 disabled:opacity-40'
  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="pagination">
      <button className={arrow} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label={t('c.prev')}>
        <ChevronLeft size={18} />
      </button>
      {out.map((n) =>
        typeof n === 'string' ? (
          <span key={n} className="px-1 text-slate2-400">
            …
          </span>
        ) : (
          <button
            key={n}
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
            className={`h-10 min-w-10 rounded-xl px-3 text-sm font-semibold transition ${n === page ? 'bg-wine-600 text-white' : 'bg-paper hover:bg-ivory-100'}`}
          >
            {n}
          </button>
        ),
      )}
      <button
        className={arrow}
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        aria-label={t('c.next')}
      >
        <ChevronRight size={18} />
      </button>
    </nav>
  )
}

export const useToast = create((set) => ({
  items: [],
  push: (type, text) => {
    const id = Math.random().toString(36).slice(2)
    set((s) => ({ items: [...s.items, { id, type, text }] }))
    setTimeout(() => set((s) => ({ items: s.items.filter((i) => i.id !== id) })), 4200)
  },
}))
export const toast = (type, text) => useToast.getState().push(type, text)
export function Toaster() {
  const items = useToast((s) => s.items)
  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      <AnimatePresence>
        {items.map((i) => (
          <motion.div
            key={i.id}
            layout
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40 }}
            className="pointer-events-auto flex items-start gap-3 rounded-xl bg-ink-900 p-4 text-sm font-medium text-white shadow-lift ring-1 ring-white/10"
          >
            {i.type === 'error' ? (
              <XCircle size={18} className="mt-0.5 shrink-0 text-[#F6968E]" />
            ) : (
              <CheckCircle2
                size={18}
                className={`mt-0.5 shrink-0 ${i.type === 'warn' ? 'text-[#ECB060]' : 'text-[#67CF9C]'}`}
              />
            )}
            <span>{i.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
export function Modal({ open, onClose, children, className = '' }) {
  useEffect(() => {
    if (!open) return
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] grid place-items-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            className={`relative w-full max-w-md rounded-xl2 bg-paper p-6 shadow-lift ${className}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
export function ConfirmModal({ open, title, text, onConfirm, onClose, loading }) {
  const t = useT()
  return (
    <Modal open={open} onClose={onClose}>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-1 text-sm text-slate2-500">{text}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn-ghost" onClick={onClose}>
          {t('c.cancel')}
        </button>
        <button className="btn-danger" onClick={onConfirm} disabled={loading}>
          {loading && <Spinner size={16} />}
          {t('c.delete')}
        </button>
      </div>
    </Modal>
  )
}

export function Menu({ trigger, children, align = 'right', className = '' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const down = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    const key = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', down)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', down)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <div ref={ref} className={`relative ${className}`}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className={`absolute z-50 mt-2 min-w-40 overflow-hidden rounded-xl border border-ivory-200 bg-paper p-1 shadow-lift ${align === 'right' ? 'right-0' : 'left-0'}`}
          >
            {children({ close: () => setOpen(false) })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
export function Avatar({ user, size = 40, className = '' }) {
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [user?.avatarUrl])
  const initials = (user?.fullName || '?')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const style = { width: size, height: size, fontSize: size * 0.38 }
  return user?.avatarUrl && !broken ? (
    <img
      onError={() => setBroken(true)}
      src={imageUrl(user.avatarUrl)}
      alt={user.fullName}
      style={style}
      className={`shrink-0 rounded-full object-cover ring-2 ring-gold-400/60 ${className}`}
    />
  ) : (
    <span
      style={style}
      className={`grid shrink-0 place-items-center rounded-full bg-gold-400 font-bold text-ink-900 ring-2 ring-gold-400/60 ${className}`}
      aria-label={user?.fullName}
    >
      {initials}
    </span>
  )
}
