export const FALLBACK_RATES = { UZS: 1, USD: 12024, EUR: 13280, RUB: 146 }
const LOC = { uz: 'uz-UZ', en: 'en-GB', ru: 'ru-RU' }
const CUR_LOC = { uz: 'en-US', en: 'en-US', ru: 'ru-RU' }

export const num = (v) => Number(v).toLocaleString('ru-RU')
export const convert = (value, from, to, rates) => (Number(value) * (rates[from] ?? 1)) / (rates[to] ?? 1)
const trim = (v, d) => Number(v.toFixed(d)).toString().replace('.', ',')

export function formatAmount(value, cur, lang, t) {
  if (cur === 'UZS') {
    const n = Math.round(value)
    const unit = t('c.cur.UZS')
    if (n >= 1e9) return `${trim(n / 1e9, 2)} ${t('c.bn')} ${unit}`
    if (n >= 1e6) return `${trim(n / 1e6, 1)} ${t('c.mn')} ${unit}`
    return `${num(n)} ${unit}`
  }
  return new Intl.NumberFormat(CUR_LOC[lang] || 'en-US', {
    style: 'currency',
    currency: cur,
    maximumFractionDigits: 0,
  }).format(value)
}

export function money(p, t, opts = {}) {
  const { cur = p.currency || 'UZS', rates = FALLBACK_RATES, lang = 'uz' } = opts
  const value = convert(p.price, p.currency || 'UZS', cur, rates)
  return `${formatAmount(value, cur, lang, t)}${p.listingType === 'RENT' ? t('c.perMonth') : ''}`
}
export const sortedImages = (p) => [...(p.images || [])].sort((a, b) => a.sortOrder - b.sortOrder)
export const catName = (c, t) => {
  const k = 'cat.' + c?.slug
  const s = t(k)
  return s === k ? c?.name : s
}
export const cityName = (c, t) => {
  const k = 'city.' + c
  const s = t(k)
  return s === k ? c : s
}
const UZ_MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek']
export const fmtDate = (d, lang) => {
  const x = new Date(d)
  if (lang === 'uz') return `${x.getDate()}-${UZ_MONTHS[x.getMonth()]}, ${x.getFullYear()}`
  return x.toLocaleDateString(LOC[lang] || 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
export const CITIES = [
  'Toshkent',
  'Samarqand',
  'Buxoro',
  'Xiva',
  'Andijon',
  'Namangan',
  "Farg'ona",
  'Nukus',
  'Chirchiq',
  'Qarshi',
  'Navoiy',
]
export const CITY_COORDS = {
  Toshkent: [41.3111, 69.2797],
  Samarqand: [39.6542, 66.9597],
  Buxoro: [39.7681, 64.4556],
  Xiva: [41.3783, 60.3639],
  Andijon: [40.7821, 72.3442],
  Namangan: [40.9983, 71.6726],
  "Farg'ona": [40.3842, 71.7843],
  Nukus: [42.4531, 59.6103],
  Chirchiq: [41.4689, 69.5822],
  Qarshi: [38.8606, 65.789],
  Navoiy: [40.0844, 65.3792],
}
export const PRICE_STEPS = { SALE: [0, 50000, 100000, 250000, 500000], RENT: [0, 300, 600, 1000, 2000] }

export function niceNumber(v) {
  if (v <= 0) return 0
  const mag = 10 ** (Math.floor(Math.log10(v)) - 1)
  return Math.round(v / mag) * mag
}
