import { Injectable } from '@nestjs/common'

export const CURRENCIES = ['UZS', 'USD', 'EUR', 'RUB'] as const
export type CurrencyCode = (typeof CURRENCIES)[number]
export type Rates = Record<CurrencyCode, number>
export type RatesSnapshot = { base: 'UZS'; rates: Rates; updatedAt: Date; source: 'cbu' | 'fallback' }

const FALLBACK: Rates = { UZS: 1, USD: 12024, EUR: 13280, RUB: 146 }
const CBU_URL = 'https://cbu.uz/oz/arkhiv-kursov-valyut/json/'
const FRESH_MS = 6 * 60 * 60 * 1000
const RETRY_MS = 5 * 60 * 1000

@Injectable()
export class CurrencyService {
  private snapshot: RatesSnapshot | null = null
  private lastAttempt = 0
  private inflight: Promise<RatesSnapshot> | null = null

  async getRates(): Promise<RatesSnapshot> {
    const age = this.snapshot ? Date.now() - this.snapshot.updatedAt.getTime() : Infinity
    if (this.snapshot && age < FRESH_MS) return this.snapshot
    if (this.snapshot && Date.now() - this.lastAttempt < RETRY_MS) return this.snapshot
    this.inflight ??= this.refresh().finally(() => {
      this.inflight = null
    })
    return this.inflight
  }

  toUzs(amount: number, currency: string, rates: Rates) {
    return amount * (rates[currency as CurrencyCode] ?? 1)
  }

  private async refresh(): Promise<RatesSnapshot> {
    this.lastAttempt = Date.now()
    try {
      const res = await fetch(CBU_URL, { signal: AbortSignal.timeout(5000) })
      if (!res.ok) throw new Error(`CBU responded ${res.status}`)
      const rows = (await res.json()) as { Ccy: string; Rate: string; Nominal: string }[]
      const rates: Rates = { ...FALLBACK }
      for (const code of CURRENCIES) {
        if (code === 'UZS') continue
        const row = rows.find((r) => r.Ccy === code)
        const value = row ? Number(row.Rate) / (Number(row.Nominal) || 1) : NaN
        if (Number.isFinite(value) && value > 0) rates[code] = value
      }
      this.snapshot = { base: 'UZS', rates, updatedAt: new Date(), source: 'cbu' }
    } catch {
      this.snapshot ??= { base: 'UZS', rates: { ...FALLBACK }, updatedAt: new Date(0), source: 'fallback' }
    }
    return this.snapshot
  }
}
