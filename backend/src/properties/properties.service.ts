import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { CreatePropertyDto } from './dto/create-property.dto.js'
import { UpdatePropertyDto } from './dto/update-property.dto.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { PaginationQueryDto } from '../common/dto/pagination-query.dto/pagination-query.dto.js'
import { Prisma } from '@prisma/client'
import { QueryPropertiesDto } from './dto/query-properties.dto.js'
import { CURRENCIES, CurrencyService, Rates } from '../currency/currency.service.js'
import { cityVariants, searchTerms } from './search-terms.js'
import { processImage, PROPERTY_IMAGE_SIZE } from '../common/upload/process-image.js'
import { ImageStorage } from '../storage/image-storage.js'

export type AuthUser = { id: number; role: string } | undefined

const CARD_INCLUDE = { images: true, category: true } satisfies Prisma.PropertyInclude
const MAP_LIMIT = 300
export const MAX_IMAGES = 10
const LAND_SLUG = 'yer'

@Injectable()
export class PropertiesService {
  constructor(
    private prisma: PrismaService,
    private currency: CurrencyService,
    private storage: ImageStorage,
  ) {}

  async create(userId: number, createPropertyDto: CreatePropertyDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: createPropertyDto.categoryId },
    })

    if (!category) {
      throw new NotFoundException('Category not found')
    }

    const rooms = createPropertyDto.rooms ?? 0
    const bathrooms = createPropertyDto.bathrooms ?? 0
    this.assertRoomsFilled(category.slug, rooms, bathrooms)

    const { title, description, price, currency, listingType, address, city, area, latitude, longitude, categoryId } =
      createPropertyDto

    return this.prisma.property.create({
      data: {
        title,
        description,
        price,
        currency,
        listingType,
        address,
        city,
        area,
        latitude,
        longitude,
        categoryId,
        rooms,
        bathrooms,
        ownerId: userId,
      },
      include: CARD_INCLUDE,
    })
  }

  async findOne(id: number, user: AuthUser) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: {
        images: true,
        category: true,
        owner: { select: { id: true, fullName: true, phone: true, avatarUrl: true } },
      },
    })
    if (!property) {
      throw new NotFoundException('Property not found')
    }

    if (property.status !== 'APPROVED') {
      const isOwner = user?.id === property.ownerId
      const isAdmin = user?.role === 'ADMIN'

      if (!isOwner && !isAdmin) {
        throw new NotFoundException('Property not found')
      }
    }
    return property
  }

  async findAll(query: QueryPropertiesDto) {
    const page = query.page ?? 1
    const limit = query.limit ?? 10
    const rates = (await this.currency.getRates()).rates
    const where = this.buildWhere(query, rates)

    if (query.sort === 'price_asc' || query.sort === 'price_desc') {
      return this.findAllByPrice(where, query.sort, page, limit, rates)
    }

    const [items, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: CARD_INCLUDE,
      }),
      this.prisma.property.count({ where }),
    ])

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async findForMap(query: QueryPropertiesDto) {
    const rates = (await this.currency.getRates()).rates
    const where = this.buildWhere(query, rates)
    where.AND = [
      ...(where.AND as Prisma.PropertyWhereInput[]),
      { latitude: { not: null } },
      { longitude: { not: null } },
    ]

    return this.prisma.property.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: MAP_LIMIT,
      select: {
        id: true,
        title: true,
        price: true,
        currency: true,
        listingType: true,
        city: true,
        address: true,
        latitude: true,
        longitude: true,
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { id: true, url: true, sortOrder: true } },
      },
    })
  }

  async stats() {
    const where: Prisma.PropertyWhereInput = { status: 'APPROVED' }

    const [total, sale, byCity] = await Promise.all([
      this.prisma.property.count({ where }),
      this.prisma.property.count({ where: { ...where, listingType: 'SALE' } }),
      this.prisma.property.groupBy({
        by: ['city'],
        where,
        _count: { _all: true },
        orderBy: { _count: { city: 'desc' } },
        take: 8,
      }),
    ])

    return {
      total,
      sale,
      rent: total - sale,
      byCity: byCity.map((c) => ({ city: c.city, count: c._count._all })),
    }
  }

  async addImage(propertyId: number, userId: number, file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Image file is required')
    }

    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
    })
    if (!property) {
      throw new NotFoundException('Property not found')
    }

    if (property.ownerId !== userId) {
      throw new ForbiddenException('You can only add images to your own property')
    }

    const count = await this.prisma.propertyImage.count({ where: { propertyId } })
    if (count >= MAX_IMAGES) {
      throw new BadRequestException(`A listing can have at most ${MAX_IMAGES} images`)
    }

    const url = await this.storage.save('properties', await processImage(file.buffer, PROPERTY_IMAGE_SIZE))

    try {
      if (property.status !== 'PENDING') {
        await this.prisma.property.update({ where: { id: propertyId }, data: { status: 'PENDING' } })
      }

      const last = await this.prisma.propertyImage.findFirst({
        where: { propertyId },
        orderBy: { sortOrder: 'desc' },
      })
      const sortOrder = last ? last.sortOrder + 1 : 0

      return await this.prisma.propertyImage.create({ data: { url, propertyId, sortOrder } })
    } catch (error) {
      await this.storage.remove(url)
      throw error
    }
  }

  async update(id: number, userId: number, updatePropertyDto: UpdatePropertyDto) {
    const property = await this.prisma.property.findUnique({
      where: { id },
    })

    if (!property) {
      throw new NotFoundException('Property not found')
    }

    if (property.ownerId !== userId) {
      throw new ForbiddenException('You can only edit your own property')
    }

    const category = await this.prisma.category.findUnique({
      where: { id: updatePropertyDto.categoryId ?? property.categoryId },
    })
    if (!category) {
      throw new NotFoundException('Category not found')
    }
    this.assertRoomsFilled(
      category.slug,
      updatePropertyDto.rooms ?? property.rooms,
      updatePropertyDto.bathrooms ?? property.bathrooms,
    )

    const changed = this.hasChanges(property, updatePropertyDto)

    return this.prisma.property.update({
      where: { id },
      data: changed ? Object.assign({}, updatePropertyDto, { status: 'PENDING' as const }) : updatePropertyDto,
      include: CARD_INCLUDE,
    })
  }

  async remove(id: number, userId: number) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: { images: true },
    })

    if (!property) {
      throw new NotFoundException('Property not found')
    }

    if (property.ownerId !== userId) {
      throw new ForbiddenException('You can only delete your own property')
    }

    await this.prisma.property.delete({ where: { id } })
    await Promise.all(property.images.map((image) => this.storage.remove(image.url)))
    return { message: 'Property deleted' }
  }

  async removeImage(propertyId: number, imageId: number, userId: number) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
    })

    if (!property) {
      throw new NotFoundException('Property not found')
    }

    if (property.ownerId !== userId) {
      throw new ForbiddenException('You can only delete images of your own property')
    }

    const image = await this.prisma.propertyImage.findUnique({
      where: { id: imageId },
    })

    if (!image || image.propertyId !== propertyId) {
      throw new NotFoundException('Image not found')
    }

    await this.prisma.propertyImage.delete({ where: { id: imageId } })
    await this.storage.remove(image.url)

    return { message: 'Image deleted' }
  }

  async findMine(userId: number, query: PaginationQueryDto) {
    const page = query.page ?? 1
    const limit = query.limit ?? 10
    const where = { ownerId: userId }
    const [items, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: CARD_INCLUDE,
      }),
      this.prisma.property.count({ where }),
    ])

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  private async findAllByPrice(
    where: Prisma.PropertyWhereInput,
    sort: 'price_asc' | 'price_desc',
    page: number,
    limit: number,
    rates: Rates,
  ) {
    const rows = await this.prisma.property.findMany({ where, select: { id: true, price: true, currency: true } })
    const direction = sort === 'price_asc' ? 1 : -1
    const value = (row: { price: Prisma.Decimal; currency: string }) =>
      this.currency.toUzs(Number(row.price), row.currency, rates)
    rows.sort((a, b) => (value(a) - value(b)) * direction || a.id - b.id)

    const ids = rows.slice((page - 1) * limit, page * limit).map((row) => row.id)
    const found = await this.prisma.property.findMany({ where: { id: { in: ids } }, include: CARD_INCLUDE })
    const items = ids.flatMap((id) => found.filter((p) => p.id === id))

    return { items, total: rows.length, page, limit, totalPages: Math.ceil(rows.length / limit) }
  }

  private buildWhere(query: QueryPropertiesDto, rates: Rates): Prisma.PropertyWhereInput {
    const { q, city, type, rooms, bathrooms, category, minPrice, maxPrice, minArea, maxArea } = query

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new BadRequestException('minPrice must not be greater than maxPrice')
    }
    if (minArea !== undefined && maxArea !== undefined && minArea > maxArea) {
      throw new BadRequestException('minArea must not be greater than maxArea')
    }

    const and: Prisma.PropertyWhereInput[] = []
    const where: Prisma.PropertyWhereInput = { status: 'APPROVED', AND: and }

    if (city) {
      and.push({ OR: cityVariants(city).map((v) => ({ city: { contains: v, mode: 'insensitive' as const } })) })
    }

    if (type) {
      where.listingType = type
    }

    if (rooms !== undefined) {
      where.rooms = rooms
    }

    if (bathrooms !== undefined) {
      where.bathrooms = bathrooms
    }

    if (category) {
      if (/^\d+$/.test(category)) {
        where.categoryId = Number(category)
      } else {
        where.category = { slug: category }
      }
    }

    if (minArea !== undefined || maxArea !== undefined) {
      where.area = {
        ...(minArea !== undefined && { gte: minArea }),
        ...(maxArea !== undefined && { lte: maxArea }),
      }
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const base = rates[(query.priceCurrency ?? 'UZS') as keyof Rates]
      and.push({
        OR: CURRENCIES.map((code) => ({
          currency: code,
          price: {
            ...(minPrice !== undefined && { gte: Math.floor(((minPrice * base) / rates[code]) * 100) / 100 }),
            ...(maxPrice !== undefined && { lte: Math.ceil(((maxPrice * base) / rates[code]) * 100) / 100 }),
          },
        })),
      })
    }

    for (const { term, variants } of q ? searchTerms(q) : []) {
      const fields = variants.flatMap((v) => [
        { title: { contains: v, mode: 'insensitive' as const } },
        { description: { contains: v, mode: 'insensitive' as const } },
        { address: { contains: v, mode: 'insensitive' as const } },
        { city: { contains: v, mode: 'insensitive' as const } },
        { category: { name: { contains: v, mode: 'insensitive' as const } } },
      ])
      and.push({ OR: /^\d+$/.test(term) && Number(term) < 100 ? [...fields, { rooms: Number(term) }] : fields })
    }

    return where
  }

  private hasChanges(current: object, changes: object) {
    const stored = current as Record<string, unknown>
    return Object.entries(changes).some(([key, value]) => value !== undefined && String(stored[key]) !== String(value))
  }

  private assertRoomsFilled(categorySlug: string, rooms: number, bathrooms: number) {
    if (categorySlug !== LAND_SLUG && (rooms < 1 || bathrooms < 1)) {
      throw new BadRequestException('rooms and bathrooms must be at least 1 for this category')
    }
  }
}
