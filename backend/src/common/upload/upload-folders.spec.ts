import type { INestApplication } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { ServeStaticModule } from '@nestjs/serve-static'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { uploadFolders } from './upload-folders.js'

// Nest's testing module does not serve static files, so this uses NestFactory.
describe('uploadFolders', () => {
  let root: string
  let app: INestApplication

  beforeAll(async () => {
    root = mkdtempSync(join(tmpdir(), 'uytop-folders-'))
    mkdirSync(join(root, 'prisma', 'seed-assets'), { recursive: true })
    mkdirSync(join(root, 'uploads'))
    writeFileSync(join(root, 'prisma', 'seed-assets', 'seed-1.jpg'), 'demo')
    writeFileSync(join(root, 'uploads', 'own.jpg'), 'own')
    app = await NestFactory.create(ServeStaticModule.forRoot(...uploadFolders(root)), { logger: false })
    await app.init()
  })

  afterAll(async () => {
    await app.close()
    rmSync(root, { recursive: true, force: true })
  })

  it.each([
    ['seed-1.jpg', 'demo'],
    ['own.jpg', 'own'],
  ])('serves %s with the safe headers', async (name, text) => {
    const res = await request(app.getHttpServer()).get(`/uploads/${name}`).expect(200)
    expect(String(res.body)).toBe(text)
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin')
  })

  it('answers 404 for a missing photo', async () => {
    await request(app.getHttpServer()).get('/uploads/missing.jpg').expect(404)
  })
})
