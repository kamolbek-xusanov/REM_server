import axios from 'axios'
import { safeImageUrl } from './safe-url'

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')
const TOKEN_KEY = 'uytop.token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// The free API host falls asleep and may need about a minute to wake up.
export const api = axios.create({ baseURL: API_URL, timeout: 70000 })

api.interceptors.request.use((cfg) => {
  const t = tokenStore.get()
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn
}

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && tokenStore.get()) onUnauthorized()
    return Promise.reject(err)
  },
)

export function parseError(err) {
  const status = err.response?.status ?? 0
  const raw = err.response?.data?.message
  const messages = Array.isArray(raw) ? raw : raw ? [raw] : []
  return { status, messages, network: !err.response }
}

export const imageUrl = (u) => safeImageUrl(u, API_URL)
export const toNumber = (v) => Number(v)

export const onImgError = (e) => {
  e.currentTarget.onerror = null
  e.currentTarget.src = '/hero.jpg'
}
