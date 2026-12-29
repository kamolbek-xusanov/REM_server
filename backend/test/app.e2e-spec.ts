import { ValidationPipe } from '@nestjs/common'
import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import sharp from 'sharp'
import request from 'supertest'
import { corsOptions } from '../src/common/security/cors.js'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const categories = [{ id: 1, name: 'Kvartira', slug: 'kvartira' }]
const prismaMock = {
  $connect: vi.fn(),
  $disconnect: vi.fn(),
  category: { findMany: vi.fn().mockResolvedValue(categories) },
  property: { findUnique: vi.fn().mockResolvedValue({ id: 5, ownerId: 7, status: 'PENDING' }) },
  propertyImage: {
    count: vi.fn().mockResolvedValue(0),
    findFirst: vi.fn().mockResolvedValue(null),
    create: vi.fn(({ data }: { data: object }) => Promise.resolve({ id: 1, ...data })),
  },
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
    app.enableCors(corsOptions('http://localhost:5173'))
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

  it('lets the site send a JSON sign-in request, and no other site', async () => {
    const preflight = (origin: string) =>
      request(app.getHttpServer())
        .options('/auth/login')
        .set({ Origin: origin, 'Access-Control-Request-Method': 'POST' })
    const allowed = await preflight('https://remserver.netlify.app')
    const refused = await preflight('https://evil.example')
    expect(allowed.headers['access-control-allow-origin']).toBe('https://remserver.netlify.app')
    expect(refused.headers['access-control-allow-origin']).toBeUndefined()
  })

  it('POST /auth/google validates the body and refuses a fake token', async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client')
    const server = app.getHttpServer()
    await request(server).post('/auth/google').send({}).expect(400)
    await request(server).post('/auth/google').send({ credential: 'fake' }).expect(401)
  })

  describe('photo upload to Supabase', () => {
    const upload = (file: Buffer, contentType: string) =>
      request(app.getHttpServer())
        .post('/properties/5/images')
        .set('Authorization', `Bearer ${new JwtService({ secret: 'test-secret' }).sign({ sub: 7, role: 'USER' })}`)
        .attach('file', file, { filename: 'photo', contentType })

    beforeAll(() => {
      vi.stubEnv('SUPABASE_URL', 'https://demo.supabase.co')
      vi.stubEnv('SUPABASE_SECRET_KEY', 'test-key')
    })

    afterAll(() => {
      vi.stubEnv('SUPABASE_URL', undefined)
      vi.stubEnv('SUPABASE_SECRET_KEY', undefined)
    })

    it('stores a compressed photo and returns its public address', async () => {
      const storage = vi.fn().mockResolvedValue(new Response('{}'))
      vi.stubGlobal('fetch', storage)
      const photo = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: 'red' } })
        .jpeg()
        .toBuffer()

      const res = await upload(photo, 'image/jpeg').expect(201)

      expect(res.body.url).toMatch(
        /^https:\/\/demo\.supabase\.co\/storage\/v1\/object\/public\/images\/properties\/.+\.webp$/,
      )
      const sent = Buffer.from(storage.mock.calls[0][1].body)
      expect(await sharp(sent).metadata()).toMatchObject({ format: 'webp', width: 1600, height: 800 })
    })

    it('refuses other file types, fake images and files that are too large', async () => {
      await upload(Buffer.from('%PDF'), 'application/pdf').expect(400)
      await upload(Buffer.from('<script>1</script>'), 'image/jpeg').expect(400)
      await upload(Buffer.alloc(5 * 1024 * 1024 + 1), 'image/jpeg').expect(413)
    })
  })
})
