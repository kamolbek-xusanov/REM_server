import { afterEach, describe, expect, it, vi } from 'vitest'
import { CurrencyService } from './currency.service.js'

const cbuRows = [
  { Ccy: 'USD', Rate: '12000.5', Nominal: '1' },
  { Ccy: 'RUB', Rate: '1460', Nominal: '10' },
]

describe('CurrencyService', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('reads rates from the central bank and divides by the nominal', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => cbuRows }))
    const snapshot = await new CurrencyService().getRates()

    expect(snapshot.source).toBe('cbu')
    expect(snapshot.rates.UZS).toBe(1)
    expect(snapshot.rates.USD).toBe(12000.5)
    expect(snapshot.rates.RUB).toBe(146)
  })

  it('falls back to built-in rates when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const snapshot = await new CurrencyService().getRates()

    expect(snapshot.source).toBe('fallback')
    expect(snapshot.rates.UZS).toBe(1)
    expect(snapshot.rates.USD).toBeGreaterThan(1000)
  })

  it('caches the result between calls', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => cbuRows })
    vi.stubGlobal('fetch', fetchMock)
    const service = new CurrencyService()
    await service.getRates()
    await service.getRates()

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("converts amounts to so'm and ignores unknown currencies", () => {
    const service = new CurrencyService()
    const rates = { UZS: 1, USD: 12000, EUR: 13000, RUB: 146 }

    expect(service.toUzs(10, 'USD', rates)).toBe(120000)
    expect(service.toUzs(10, 'XYZ', rates)).toBe(10)
  })
})
