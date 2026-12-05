import { create } from 'zustand'

const KEY = 'uytop.theme'
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches
const read = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}
const apply = (dark) => document.documentElement.classList.toggle('dark', dark)

export const useTheme = create((set, get) => ({
  dark: read() ? read() === 'dark' : systemDark(),
  toggle: () => {
    const dark = !get().dark
    try {
      localStorage.setItem(KEY, dark ? 'dark' : 'light')
    } catch {
      return
    }
    apply(dark)
    set({ dark })
  },
}))

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  if (read()) return
  apply(e.matches)
  useTheme.setState({ dark: e.matches })
})
