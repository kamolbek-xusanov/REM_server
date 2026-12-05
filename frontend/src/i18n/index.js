import { create } from 'zustand'
import dict from './dict'

export const LANGS = [
  { code: 'uz', label: 'UZ', name: "O'zbekcha" },
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'ru', label: 'RU', name: 'Русский' },
]
const IDX = { uz: 0, en: 1, ru: 2 }
const KEY = 'uytop.lang'
const stored = localStorage.getItem(KEY)

export const useLang = create((set) => ({
  lang: stored in IDX ? stored : 'uz',
  setLang: (lang) => {
    localStorage.setItem(KEY, lang)
    document.documentElement.lang = lang
    set({ lang })
  },
}))

export function useT() {
  const lang = useLang((s) => s.lang)
  return (key, vars) => {
    let s = dict[key]?.[IDX[lang]] ?? key
    if (vars) for (const k in vars) s = s.replaceAll(`{${k}}`, vars[k])
    return s
  }
}
