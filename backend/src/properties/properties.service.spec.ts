import { BadRequestException, NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CurrencyService } from '../currency/currency.service.js'
import { PropertiesService } from './properties.service.js'

const rates = { UZS: 1, USD: 12000, EUR: 13000, RUB: 146 }

type Internals = {
  buildWhere: (query: object, rates: object) => Record<string, unknown> & { AND: Record<string, unknown>[] }
}

const baseDto = {
  title: 'Test',
  description: 'Test',
  address: 'Street 1',
  city: 'Toshkent',
  price: 1000,
  area: 50,
  listingType: 'SALE',
  categoryId: 1,
} as never

const build = () => {
  const prisma = {
    category: { findUnique: vi.fn() },
    property: { create: vi.fn().mockResolvedValue({ id: 1 }), findMany: vi.fn(), count: vi.fn() },
  }
  const currency = new CurrencyService()
  vi.spyOn(currency, 'getRates').mockResolvedValue({ base: 'UZS', rates, updatedAt: new Date(), source: 'fallback' })
  const service = new PropertiesService(prisma as never, currency, {} as never)
  return { prisma, service, internals: service as unknown as Internals }
}

describe('PropertiesService.buildWhere', () => {
  it('only returns approved listings', () => {
    const { internals } = build()
    expect(internals.buildWhere({}, rates).status).toBe('APPROVED')
  })

  it('adds one condition per search word', () => {
    const { internals } = build()
    expect(internals.buildWhere({ q: 'Tashkent 3 xonali' }, rates).AND).toHaveLength(3)
  })

  it('matches a numeric word against the number of rooms too', () => {
    const { internals } = build()
    const [condition] = internals.buildWhere({ q: '3' }, rates).AND
    expect(JSON.stringify(condition)).toContain('"rooms":3')
  })

  it('converts the price range into every stored currency', () => {
    const { internals } = build()
    const [condition] = internals.buildWhere({ minPrice: 100, maxPrice: 200, priceCurrency: 'USD' }, rates).AND
    const branches = (condition as { OR: { currency: string; price: { gte: number; lte: number } }[] }).OR

    expect(branches.find((b) => b.currency === 'UZS')?.price).toEqual({ gte: 1_200_000, lte: 2_400_000 })
    expect(branches.find((b) => b.currency === 'USD')?.price).toEqual({ gte: 100, lte: 200 })
  })

  it('rejects an inverted price range', () => {
    const { internals } = build()
    expect(() => internals.buildWhere({ minPrice: 10, maxPrice: 5 }, rates)).toThrowError(BadRequestException)
  })

  it('filters by category id or slug', () => {
    const { internals } = build()
    expect(internals.buildWhere({ category: '4' }, rates).categoryId).toBe(4)
    expect(internals.buildWhere({ category: 'yer' }, rates).category).toEqual({ slug: 'yer' })
  })
})

describe('PropertiesService.create', () => {
  let ctx: ReturnType<typeof build>

  beforeEach(() => {
    ctx = build()
  })

  it('fails when the category does not exist', async () => {
    ctx.prisma.category.findUnique.mockResolvedValue(null)
    await expect(ctx.service.create(1, baseDto)).rejects.toBeInstanceOf(NotFoundException)
  })

  it('requires rooms and bathrooms for apartments', async () => {
    ctx.prisma.category.findUnique.mockResolvedValue({ id: 1, slug: 'kvartira' })
    await expect(ctx.service.create(1, baseDto)).rejects.toBeInstanceOf(BadRequestException)
  })

  it('lets land be listed without rooms and bathrooms', async () => {
    ctx.prisma.category.findUnique.mockResolvedValue({ id: 4, slug: 'yer' })
    await ctx.service.create(7, baseDto)

    expect(ctx.prisma.property.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ rooms: 0, bathrooms: 0, ownerId: 7 }) }),
    )
  })
})

describe('PropertiesService.findAll', () => {
  it("sorts by price after converting every currency to so'm", async () => {
    const { prisma, service } = build()
    prisma.property.findMany
      .mockResolvedValueOnce([
        { id: 1, price: '100', currency: 'USD' },
        { id: 2, price: '900000', currency: 'UZS' },
        { id: 3, price: '50', currency: 'EUR' },
      ])
      .mockResolvedValueOnce([{ id: 1 }, { id: 2 }, { id: 3 }])

    const result = await service.findAll({ sort: 'price_asc', page: 1, limit: 10 } as never)

    expect(prisma.property.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { id: { in: [3, 2, 1] } } }),
    )
    expect(result.items.map((p) => p.id)).toEqual([3, 2, 1])
    expect(result.total).toBe(3)
  })
})
