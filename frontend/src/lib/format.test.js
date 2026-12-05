import { describe, expect, it } from 'vitest'
import { FALLBACK_RATES, convert, fmtDate, formatAmount, money, niceNumber, num, sortedImages } from './format'

const t = (key) => ({ 'c.cur.UZS': "so'm", 'c.bn': 'mlrd', 'c.mn': 'mln', 'c.perMonth': '/oy' })[key] ?? key

describe('formatAmount', () => {
  it("shortens big so'm amounts", () => {
    expect(formatAmount(850_000_000, 'UZS', 'uz', t)).toBe("850 mln so'm")
    expect(formatAmount(1_400_000_000, 'UZS', 'uz', t)).toBe("1,4 mlrd so'm")
    expect(formatAmount(1_500_000, 'UZS', 'uz', t)).toBe("1,5 mln so'm")
  })

  it("keeps small so'm amounts in full", () => {
    expect(formatAmount(250_000, 'UZS', 'uz', t)).toBe(`${num(250_000)} so'm`)
  })

  it('formats foreign currencies with their symbol', () => {
    expect(formatAmount(1200, 'USD', 'en', t)).toBe('$1,200')
  })
})

describe('convert', () => {
  it("goes through so'm using the given rates", () => {
    const rates = { UZS: 1, USD: 12000, EUR: 13000, RUB: 146 }
    expect(convert(100, 'USD', 'UZS', rates)).toBe(1_200_000)
    expect(convert(1_200_000, 'UZS', 'USD', rates)).toBe(100)
    expect(convert(100, 'USD', 'USD', rates)).toBe(100)
  })
})

describe('money', () => {
  it('adds the per-month suffix for rent only', () => {
    const rent = { price: '6500000', currency: 'UZS', listingType: 'RENT' }
    const sale = { price: '6500000', currency: 'UZS', listingType: 'SALE' }

    expect(money(rent, t, { rates: FALLBACK_RATES })).toBe("6,5 mln so'm/oy")
    expect(money(sale, t, { rates: FALLBACK_RATES })).toBe("6,5 mln so'm")
  })

  it('converts to the requested currency', () => {
    const listing = { price: '1000', currency: 'USD', listingType: 'SALE' }
    const rates = { UZS: 1, USD: 12000, EUR: 13000, RUB: 146 }

    expect(money(listing, t, { cur: 'UZS', rates })).toBe("12 mln so'm")
  })
})

describe('niceNumber', () => {
  it('rounds to two significant digits', () => {
    expect(niceNumber(12345)).toBe(12000)
    expect(niceNumber(987654)).toBe(990000)
    expect(niceNumber(0)).toBe(0)
  })
})

describe('fmtDate', () => {
  it('writes Uzbek dates with a month abbreviation', () => {
    expect(fmtDate('2026-11-19T10:00:00Z', 'uz')).toMatch(/^\d{1,2}-noy, 2026$/)
  })
})

describe('sortedImages', () => {
  it('orders images by sortOrder without mutating the input', () => {
    const images = [
      { id: 1, sortOrder: 2 },
      { id: 2, sortOrder: 0 },
    ]
    expect(sortedImages({ images }).map((i) => i.id)).toEqual([2, 1])
    expect(images[0].id).toBe(1)
  })
})
