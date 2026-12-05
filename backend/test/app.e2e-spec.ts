import { ValidationPipe } from '@nestjs/common'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const categories = [{ id: 1, name: 'Kvartira', slug: 'kvartira' }]
const prismaMock = {
  $connect: vi.fn(),
  $disconnect: vi.fn(),
  category: { findMany: vi.fn().mockResolvedValue(categories) },
}

describe('API (e2e, database mocked)', () => {
  let app: INestApplication
  let modules: { AppModule: new () => object; PrismaService: new () => object }

  beforeAll(async () => {
    vi.stubEnv('JWT_SECRET', 'test-secret')
    const [{ AppModule }, { PrismaService }] = await Promise.all([
      import('../src/app.module.js'),
      import('../src/prisma/prisma.service.js'),
    ])
    modules = { AppModule, PrismaService }
  })

  beforeEach(async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const moduleRef = await Test.createTestingModule({ imports: [modules.AppModule] })
      .overrideProvider(modules.PrismaService)
      .useValue(prismaMock)
      .compile()

    app = moduleRef.createNestApplication()
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
    await app.init()
  })

  afterEach(async () => {
    await app.close()
    vi.unstubAllGlobals()
  })

  it('GET / reports the service status', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200)
    expect(res.body).toEqual({ name: 'UyTop API', status: 'ok' })
  })

  it('GET /categories returns the category list', async () => {
    const res = await request(app.getHttpServer()).get('/categories').expect(200)
    expect(res.body).toEqual(categories)
  })

  it('GET /currency/rates returns rates even when the bank is unreachable', async () => {
    const res = await request(app.getHttpServer()).get('/currency/rates').expect(200)
    expect(res.body.rates.UZS).toBe(1)
    expect(res.body.source).toBe('fallback')
  })

  it('GET /properties rejects an inverted price range', async () => {
    await request(app.getHttpServer()).get('/properties?minPrice=10&maxPrice=5').expect(400)
  })

  it('GET /users/me needs a token', async () => {
    await request(app.getHttpServer()).get('/users/me').expect(401)
  })

  it('POST /auth/login validates the body', async () => {
    await request(app.getHttpServer()).post('/auth/login').send({}).expect(400)
  })

  it('POST /auth/login slows down repeated attempts', async () => {
    const server = app.getHttpServer()
    for (let i = 0; i < 10; i++) await request(server).post('/auth/login').send({})
    await request(server).post('/auth/login').send({}).expect(429)
  })
})
