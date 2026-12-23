import { ValidationPipe } from '@nestjs/common'
import { describe, expect, it, vi } from 'vitest'
import { CreatePropertyDto } from './create-property.dto.js'
import { QueryPropertiesDto } from './query-properties.dto.js'
import { UpdatePropertyDto } from './update-property.dto.js'

vi.mock('@prisma/client', () => ({
  PrismaClient: class {},
  ListingType: { SALE: 'SALE', RENT: 'RENT' },
  PropertyStatus: { PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED' },
}))

const pipe = new ValidationPipe({ whitelist: true, transform: true })
const run = (metatype: new () => object, body: object) => pipe.transform(body, { type: 'body', metatype })
const rejects = (metatype: new () => object, body: object) => expect(run(metatype, body)).rejects.toThrow()

const valid = {
  title: 'Keng kvartira',
  description: 'Markazda, yangi ta’mir',
  address: 'Amir Temur ko‘chasi 1',
  city: 'Toshkent',
  price: 50000,
  area: 60,
  listingType: 'SALE',
  categoryId: 1,
}

describe('CreatePropertyDto', () => {
  it('accepts a normal listing and trims its text', async () => {
    const dto = await run(CreatePropertyDto, { ...valid, title: '  Keng kvartira  ', city: ' Toshkent ' })
    expect(dto).toMatchObject({ title: 'Keng kvartira', city: 'Toshkent' })
  })

  it('accepts text at the limit and rejects one more', async () => {
    await run(CreatePropertyDto, { ...valid, title: 'a'.repeat(200) })
    await rejects(CreatePropertyDto, { ...valid, title: 'a'.repeat(201) })
    await run(CreatePropertyDto, { ...valid, description: 'a'.repeat(5000) })
    await rejects(CreatePropertyDto, { ...valid, description: 'a'.repeat(5001) })
    await run(CreatePropertyDto, { ...valid, address: 'a'.repeat(300) })
    await rejects(CreatePropertyDto, { ...valid, address: 'a'.repeat(301) })
    await run(CreatePropertyDto, { ...valid, city: 'a'.repeat(100) })
    await rejects(CreatePropertyDto, { ...valid, city: 'a'.repeat(101) })
  })

  it('rejects text that is only spaces', async () => {
    await rejects(CreatePropertyDto, { ...valid, title: '   ' })
    await rejects(CreatePropertyDto, { ...valid, description: '\n\n' })
  })

  it('keeps HTML-looking text as plain text', async () => {
    const dto = await run(CreatePropertyDto, { ...valid, description: 'narx < 50 000, <b>arzon</b>' })
    expect(dto).toMatchObject({ description: 'narx < 50 000, <b>arzon</b>' })
  })
})

describe('UpdatePropertyDto', () => {
  it('applies the same rules to the fields that are sent', async () => {
    expect(await run(UpdatePropertyDto, { title: '  Yangi  ' })).toMatchObject({ title: 'Yangi' })
    await rejects(UpdatePropertyDto, { title: 'a'.repeat(201) })
    await rejects(UpdatePropertyDto, { city: '   ' })
    await run(UpdatePropertyDto, {})
  })
})

describe('QueryPropertiesDto', () => {
  it('limits the length of the text filters', async () => {
    await run(QueryPropertiesDto, { city: 'a'.repeat(100), category: 'a'.repeat(100) })
    await rejects(QueryPropertiesDto, { city: 'a'.repeat(101) })
    await rejects(QueryPropertiesDto, { category: 'a'.repeat(101) })
  })
})
