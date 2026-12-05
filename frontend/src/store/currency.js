import { create } from 'zustand'

export const CURRENCIES = ['UZS', 'USD', 'EUR', 'RUB']
const KEY = 'uytop.cur'
const stored = localStorage.getItem(KEY)

export const useCurrency = create((set) => ({
  cur: CURRENCIES.includes(stored) ? stored : 'UZS',
  setCur: (cur) => {
    localStorage.setItem(KEY, cur)
    set({ cur })
  },
}))
