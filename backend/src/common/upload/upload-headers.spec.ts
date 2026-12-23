import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import express from 'express'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { setUploadHeaders } from './upload-headers.js'

describe('setUploadHeaders', () => {
  let dir: string
  let app: express.Express

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'uytop-static-'))
    const polyglot = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('<script>1</script>')])
    writeFileSync(join(dir, 'photo.jpg'), polyglot)
    writeFileSync(join(dir, 'legacy.html'), polyglot)
    app = express()
    app.use('/uploads', express.static(dir, { setHeaders: setUploadHeaders }))
  })

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  it('serves images as images and forbids content sniffing', async () => {
    const res = await request(app).get('/uploads/photo.jpg')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toBe('image/jpeg')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
  })

  it('keeps cross-origin image loading working for the frontend', async () => {
    const res = await request(app).get('/uploads/photo.jpg')
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin')
  })

  it('sandboxes anything that is opened as a page, even old html files', async () => {
    const res = await request(app).get('/uploads/legacy.html')
    expect(res.headers['content-security-policy']).toBe("default-src 'none'; sandbox")
    expect(res.headers['x-content-type-options']).toBe('nosniff')
  })
})
