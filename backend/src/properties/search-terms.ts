const ALIASES: Record<string, string[]> = {
  tashkent: ['toshkent'],
  ташкент: ['toshkent'],
  toshkent: ['tashkent'],
  samarkand: ['samarqand'],
  самарканд: ['samarqand'],
  bukhara: ['buxoro'],
  бухара: ['buxoro'],
  khiva: ['xiva'],
  хива: ['xiva'],
  andijan: ['andijon'],
  андижан: ['andijon'],
  fergana: ["farg'ona"],
  фергана: ["farg'ona"],
  namangan: ['namangan'],
  наманган: ['namangan'],
  nukus: ['nukus'],
  нукус: ['nukus'],
  chirchik: ['chirchiq'],
  чирчик: ['chirchiq'],
  apartment: ['kvartira'],
  flat: ['kvartira'],
  квартира: ['kvartira'],
  house: ['uy'],
  дом: ['uy'],
  office: ['ofis'],
  офис: ['ofis'],
  land: ['yer'],
  участок: ['yer'],
}

export function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(/[ʻʼ’‘`´]/g, "'")
    .trim()
}

export function searchTerms(q: string) {
  return normalizeText(q)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6)
    .map((term) => ({ term, variants: [...new Set([term, ...(ALIASES[term] ?? [])])] }))
}

export function cityVariants(city: string) {
  const normalized = normalizeText(city)
  return [...new Set([normalized, ...(ALIASES[normalized] ?? [])])]
}
