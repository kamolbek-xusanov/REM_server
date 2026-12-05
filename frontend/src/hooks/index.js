import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { categoryService, currencyService, favoriteService, inquiryService } from '../services'
import { useAuth } from '../store/auth'
import { useCurrency } from '../store/currency'
import { useLang, useT } from '../i18n'
import { FALLBACK_RATES, PRICE_STEPS, convert, formatAmount, money, niceNumber } from '../lib/format'

export function useDebounced(value, ms = 450) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}
export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: categoryService.list, staleTime: Infinity })

export function useFavorites() {
  const user = useAuth((s) => s.user)
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['favorites'], queryFn: favoriteService.list, enabled: !!user })
  const ids = new Set((q.data || []).map((f) => f.propertyId))
  const m = useMutation({
    mutationFn: ({ id, on }) => (on ? favoriteService.remove(id) : favoriteService.add(id)),
    onSettled: () => qc.invalidateQueries({ queryKey: ['favorites'] }),
  })
  return {
    ids,
    list: q.data,
    isLoading: q.isLoading,
    isError: q.isError,
    refetch: q.refetch,
    toggle: (id) => m.mutate({ id, on: ids.has(id) }),
  }
}

export function useRates() {
  const q = useQuery({ queryKey: ['rates'], queryFn: currencyService.rates, staleTime: 3600000, retry: 0 })
  return q.data?.rates || FALLBACK_RATES
}
export function useMoney() {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const cur = useCurrency((s) => s.cur)
  const rates = useRates()
  return (p, opts = {}) => money(p, t, { cur, rates, lang, ...opts })
}
export function useUnread() {
  const user = useAuth((s) => s.user)
  const q = useQuery({ queryKey: ['unread'], queryFn: inquiryService.unread, enabled: !!user, refetchInterval: 60000 })
  return q.data?.count || 0
}

export function usePricePresets(type = 'SALE') {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const cur = useCurrency((s) => s.cur)
  const rates = useRates()
  const b = PRICE_STEPS[type].map((usd) => niceNumber(convert(usd, 'USD', cur, rates)))
  const f = (v) => formatAmount(v, cur, lang, t)
  const ranges = b.map((from, i) => ({ min: i === 0 ? undefined : from, max: b[i + 1] }))
  const options = ranges.map((r, i) => ({
    value: String(i),
    range: r,
    label: i === 0 ? `≤ ${f(r.max)}` : r.max === undefined ? `${f(r.min)}+` : `${f(r.min)} – ${f(r.max)}`,
  }))
  const toParams = (value) => {
    const r = options.find((o) => o.value === value)?.range
    return r
      ? {
          ...(r.min !== undefined && { minPrice: r.min }),
          ...(r.max !== undefined && { maxPrice: r.max }),
          priceCurrency: cur,
        }
      : {}
  }
  return { options, toParams, cur }
}

export function useMediaQuery(query) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const on = () => setMatch(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return match
}
