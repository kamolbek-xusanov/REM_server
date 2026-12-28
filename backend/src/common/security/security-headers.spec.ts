import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import express from 'express'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { setUploadHeaders } from '../upload/upload-headers.js'
import { securityHeaders } from './security-headers.js'

describe('securityHeaders', () => {
  let dir: string
  let app: express.Express

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'uytop-headers-'))
    writeFileSync(join(dir, 'photo.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xe0]))
    app = express()
    app.use(securityHeaders())
    app.use('/uploads', express.static(dir, { setHeaders: setUploadHeaders }))
    app.get('/properties', (_req, res) => res.json([]))
    app.get('/api', (_req, res) => res.send('<html></html>'))
    app.get('/api-json', (_req, res) => res.json({}))
    app.get('/api/swagger-ui-bundle.js', (_req, res) => res.type('js').send('1'))
    app.get('/apiary', (_req, res) => res.json({}))
    app.get('/properties/api', (_req, res) => res.json({}))
  })

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  describe('JSON API responses', () => {
    it('lock the response down completely', async () => {
      const res = await request(app).get('/properties')
      expect(res.headers['content-security-policy']).toBe("default-src 'none';frame-ancestors 'none'")
      expect(res.headers['x-content-type-options']).toBe('nosniff')
      expect(res.headers['referrer-policy']).toBe('no-referrer')
      expect(res.headers['x-frame-options']).toBe('SAMEORIGIN')
      expect(res.headers['strict-transport-security']).toMatch(/^max-age=\d+/)
    })

    it('do not announce the framework', async () => {
      const res = await request(app).get('/properties')
      expect(res.headers).not.toHaveProperty('x-powered-by')
    })

    it('are not mistaken for documentation paths', async () => {
      for (const path of ['/apiary', '/properties/api']) {
        const res = await request(app).get(path)
        expect(res.headers['content-security-policy']).toBe("default-src 'none';frame-ancestors 'none'")
      }
    })
  })

  describe('Swagger documentation paths', () => {
    it.each(['/api', '/api-json', '/api/swagger-ui-bundle.js'])(
      '%s may load its own scripts and styles',
      async (path) => {
        const csp = (await request(app).get(path)).headers['content-security-policy']
        expect(csp).toContain("script-src 'self'")
        expect(csp).toContain("style-src 'self' https: 'unsafe-inline'")
        expect(csp).toContain("img-src 'self' data:")
        expect(csp).toContain("frame-ancestors 'none'")
        expect(csp).toContain("object-src 'none'")
      },
    )

    it('never allows inline scripts and does not force https on plain-http setups', async () => {
      const csp = (await request(app).get('/api')).headers['content-security-policy']
      expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/)
      expect(csp).not.toContain('upgrade-insecure-requests')
    })
  })

  describe('uploaded images', () => {
    it('can still be shown by the frontend on another origin, and stay sandboxed', async () => {
      const res = await request(app).get('/uploads/photo.jpg')
      expect(res.status).toBe(200)
      expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin')
      expect(res.headers['content-security-policy']).toBe("default-src 'none'; sandbox")
      expect(res.headers['x-content-type-options']).toBe('nosniff')
    })
  })
})
