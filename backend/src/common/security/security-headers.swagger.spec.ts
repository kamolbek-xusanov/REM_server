import 'reflect-metadata'
import { Controller, Get, INestApplication, Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { securityHeaders } from './security-headers.js'

@Controller('ping')
class PingController {
  @Get()
  ping() {
    return { ok: true }
  }
}

@Module({ controllers: [PingController] })
class PingModule {}

describe('securityHeaders with the real Swagger UI', () => {
  let app: INestApplication
  let html: string

  beforeAll(async () => {
    app = await NestFactory.create(PingModule, { logger: false })
    app.use(securityHeaders())
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('t').addBearerAuth().build())
    SwaggerModule.setup('api', app, document)
    await app.init()
    html = (await request(app.getHttpServer()).get('/api')).text
  })

  afterAll(async () => {
    await app.close()
  })

  it('serves a page that needs no inline script, so the CSP does not have to allow it', () => {
    const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>/g)]
    expect(inline).toHaveLength(0)
    expect(html).not.toMatch(/\son[a-z]+\s*=/i)
  })

  it('loads every script and stylesheet from its own origin, and each one is served', async () => {
    const refs = [...html.matchAll(/<(?:script|link)[^>]*\b(?:src|href)="([^"]+)"/g)].map((m) => m[1])
    expect(refs.length).toBeGreaterThanOrEqual(4)
    for (const ref of refs) {
      expect(ref).not.toMatch(/^(?:[a-z]+:)?\/\//i)
      const res = await request(app.getHttpServer()).get(ref.replace(/^\./, ''))
      expect(res.status, ref).toBe(200)
      expect(res.headers['content-security-policy'], ref).toContain("script-src 'self'")
    }
  })

  it('keeps the strict policy on the real API routes of the same app', async () => {
    const res = await request(app.getHttpServer()).get('/ping')
    expect(res.status).toBe(200)
    expect(res.headers['content-security-policy']).toBe("default-src 'none';frame-ancestors 'none'")
  })
})
