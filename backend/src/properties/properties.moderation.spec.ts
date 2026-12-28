import { BadRequestException, ForbiddenException } from '@nestjs/common'
import sharp from 'sharp'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { CurrencyService } from '../currency/currency.service.js'
import { MAX_IMAGES, PropertiesService } from './properties.service.js'

const decimal = (value: string) => ({ toString: () => value })

const stored = (overrides: object = {}) => ({
  id: 5,
  ownerId: 7,
  categoryId: 1,
  title: 'Keng kvartira',
  description: 'Markazda',
  address: 'Amir Temur 1',
  city: 'Toshkent',
  price: decimal('50000'),
  currency: 'USD',
  listingType: 'SALE',
  area: 60,
  rooms: 2,
  bathrooms: 1,
  latitude: null,
  longitude: null,
  status: 'APPROVED',
  ...overrides,
})

const build = () => {
  const prisma = {
    category: { findUnique: vi.fn().mockResolvedValue({ id: 1, slug: 'kvartira' }) },
    property: { findUnique: vi.fn(), update: vi.fn().mockResolvedValue({ id: 5 }) },
    propertyImage: {
      count: vi.fn().mockResolvedValue(0),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 9 }),
    },
  }
  const storage = { save: vi.fn().mockResolvedValue('https://storage/new.webp'), remove: vi.fn() }
  const service = new PropertiesService(prisma as never, new CurrencyService(), storage as never)
  return { prisma, service, storage }
}

const savedData = (prisma: ReturnType<typeof build>['prisma']) => prisma.property.update.mock.calls[0][0].data

describe('PropertiesService.update re-moderation', () => {
  let ctx: ReturnType<typeof build>

  beforeEach(() => {
    ctx = build()
  })

  it('sends an approved listing back to review when its text changes', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored())
    await ctx.service.update(5, 7, { title: 'Boshqa nom' } as never)
    expect(savedData(ctx.prisma)).toEqual({ title: 'Boshqa nom', status: 'PENDING' })
  })

  it('does the same for non-text fields such as the price', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored())
    await ctx.service.update(5, 7, { price: 1 } as never)
    expect(savedData(ctx.prisma)).toMatchObject({ status: 'PENDING' })
  })

  it('lets a rejected listing be corrected and sent for review again', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored({ status: 'REJECTED' }))
    await ctx.service.update(5, 7, { description: 'Tuzatildi' } as never)
    expect(savedData(ctx.prisma)).toMatchObject({ status: 'PENDING' })
  })

  it('keeps the status when the form is saved without real changes', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored())
    const sameAsStored = {
      title: 'Keng kvartira',
      description: 'Markazda',
      address: 'Amir Temur 1',
      city: 'Toshkent',
      price: 50000,
      currency: 'USD',
      listingType: 'SALE',
      area: 60,
      rooms: 2,
      bathrooms: 1,
      categoryId: 1,
      latitude: null,
      longitude: null,
    }
    await ctx.service.update(5, 7, sameAsStored as never)
    expect(savedData(ctx.prisma)).not.toHaveProperty('status')
  })

  it('ignores fields that were not sent', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored())
    await ctx.service.update(5, 7, {} as never)
    expect(savedData(ctx.prisma)).not.toHaveProperty('status')
  })

  it('never lets the request choose the status itself', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored({ status: 'PENDING' }))
    await ctx.service.update(5, 7, { title: 'Yangi', status: 'APPROVED' } as never)
    expect(savedData(ctx.prisma).status).toBe('PENDING')
  })

  it('still refuses to edit someone else’s listing', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored({ ownerId: 99 }))
    await expect(ctx.service.update(5, 7, { title: 'X' } as never)).rejects.toBeInstanceOf(ForbiddenException)
    expect(ctx.prisma.property.update).not.toHaveBeenCalled()
  })
})

describe('PropertiesService.addImage re-moderation', () => {
  let buffer: Buffer
  let ctx: ReturnType<typeof build>

  const file = () => ({ buffer }) as never

  beforeAll(async () => {
    buffer = await sharp({ create: { width: 8, height: 8, channels: 3, background: 'red' } })
      .jpeg()
      .toBuffer()
  })

  beforeEach(() => {
    ctx = build()
  })

  it('sends an approved listing back to review before the new photo is stored', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored())
    await ctx.service.addImage(5, 7, file())
    expect(ctx.prisma.property.update).toHaveBeenCalledWith({ where: { id: 5 }, data: { status: 'PENDING' } })
    expect(ctx.prisma.propertyImage.create).toHaveBeenCalled()
    expect(ctx.prisma.property.update.mock.invocationCallOrder[0]).toBeLessThan(
      ctx.prisma.propertyImage.create.mock.invocationCallOrder[0],
    )
  })

  it('leaves a listing that is already under review alone', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored({ status: 'PENDING' }))
    await ctx.service.addImage(5, 7, file())
    expect(ctx.prisma.property.update).not.toHaveBeenCalled()
    expect(ctx.prisma.propertyImage.create).toHaveBeenCalled()
  })

  it('changes nothing when the photo belongs to someone else’s listing', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored({ ownerId: 99 }))
    await expect(ctx.service.addImage(5, 7, file())).rejects.toBeInstanceOf(ForbiddenException)
    expect(ctx.prisma.property.update).not.toHaveBeenCalled()
    expect(ctx.prisma.propertyImage.create).not.toHaveBeenCalled()
  })

  it('stores the address that the storage returned', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored())
    await ctx.service.addImage(5, 7, file())
    expect(ctx.storage.save).toHaveBeenCalledWith('properties', expect.any(Buffer))
    expect(ctx.prisma.propertyImage.create).toHaveBeenCalledWith({
      data: { url: 'https://storage/new.webp', propertyId: 5, sortOrder: 0 },
    })
  })

  it('refuses one photo too many before storing it', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored())
    ctx.prisma.propertyImage.count.mockResolvedValue(MAX_IMAGES)
    await expect(ctx.service.addImage(5, 7, file())).rejects.toBeInstanceOf(BadRequestException)
    expect(ctx.storage.save).not.toHaveBeenCalled()
  })

  it('removes the stored photo again when the database fails', async () => {
    ctx.prisma.property.findUnique.mockResolvedValue(stored())
    ctx.prisma.propertyImage.create.mockRejectedValue(new Error('db down'))
    await expect(ctx.service.addImage(5, 7, file())).rejects.toThrow('db down')
    expect(ctx.storage.remove).toHaveBeenCalledWith('https://storage/new.webp')
  })
})
