import { Logger, ServiceUnavailableException } from '@nestjs/common'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { createServer, type IncomingHttpHeaders, type Server } from 'http'
import type { AddressInfo } from 'net'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocalImageStorage } from './local-image-storage.js'
import { createImageStorage } from './storage.module.js'
import { SupabaseImageStorage } from './supabase-image-storage.js'

const IMAGE = Buffer.from('image bytes')

describe('SupabaseImageStorage', () => {
  type Call = { method?: string; url?: string; headers: IncomingHttpHeaders; body: Buffer }
  let server: Server
  let origin: string
  let calls: Call[]
  let status: number
  let storage: SupabaseImageStorage

  beforeEach(async () => {
    calls = []
    status = 200
    server = createServer((req, res) => {
      const chunks: Buffer[] = []
      req.on('data', (chunk: Buffer) => chunks.push(chunk))
      req.on('end', () => {
        calls.push({ method: req.method, url: req.url, headers: req.headers, body: Buffer.concat(chunks) })
        res.writeHead(status).end('{}')
      })
    })
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    storage = new SupabaseImageStorage({ url: `${origin}/`, key: 'test-key', bucket: 'images' })
  })

  afterEach(async () => {
    server.closeAllConnections()
    await new Promise((done) => server.close(done))
  })

  it('uploads the image and returns its public address', async () => {
    const url = await storage.save('properties', IMAGE)
    expect(url).toMatch(new RegExp(`^${origin}/storage/v1/object/public/images/properties/[0-9a-f-]{36}\\.webp$`))
    expect(calls).toHaveLength(1)
    expect(calls[0].method).toBe('POST')
    expect(origin + calls[0].url).toBe(url.replace('/public/', '/'))
    expect(calls[0].body).toEqual(IMAGE)
    expect(calls[0].headers).toMatchObject({
      apikey: 'test-key',
      authorization: 'Bearer test-key',
      'content-type': 'image/webp',
    })
  })

  it('answers 503 when the storage refuses the image', async () => {
    status = 403
    await expect(storage.save('avatars', IMAGE)).rejects.toBeInstanceOf(ServiceUnavailableException)
  })

  it('accepts a key that was pasted with a line break in it', async () => {
    const env = { SUPABASE_URL: origin, SUPABASE_SECRET_KEY: ' test-\n  key\n' }
    await createImageStorage(env).save('avatars', IMAGE)
    expect(calls[0].headers.apikey).toBe('test-key')
  })

  it('never writes the key to the log', async () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
    // fetch refuses a header with a line break and quotes its value in the error
    const key = 'very-secret\nkey'
    const broken = new SupabaseImageStorage({ url: origin, key, bucket: 'images' })
    await expect(broken.save('avatars', IMAGE)).rejects.toBeInstanceOf(ServiceUnavailableException)
    expect(log).toHaveBeenCalledOnce()
    expect(String(log.mock.calls[0][0])).toContain('[key]')
    expect(String(log.mock.calls[0][0])).not.toContain('very-secret')
    log.mockRestore()
  })

  it('deletes only its own images', async () => {
    await storage.remove(await storage.save('avatars', IMAGE))
    expect(calls[1]).toMatchObject({ method: 'DELETE', url: '/storage/v1/object/images' })
    expect(JSON.parse(calls[1].body.toString())).toEqual({
      prefixes: [expect.stringMatching(/^avatars\/[0-9a-f-]{36}\.webp$/)],
    })

    await storage.remove('/uploads/old.jpg')
    await storage.remove('https://example.com/a.jpg')
    await storage.remove(null)
    expect(calls).toHaveLength(2)
  })

  it('does not fail the request when deleting fails', async () => {
    const url = await storage.save('avatars', IMAGE)
    status = 500
    await expect(storage.remove(url)).resolves.toBeUndefined()
  })
})

describe('LocalImageStorage', () => {
  let dir: string

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'uytop-storage-'))
  })

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  it('writes the file and deletes it again', async () => {
    const storage = new LocalImageStorage(dir)
    const url = await storage.save('properties', IMAGE)
    const path = join(dir, url.replace('/uploads/', ''))
    expect(readFileSync(path)).toEqual(IMAGE)
    await storage.remove(url)
    expect(existsSync(path)).toBe(false)
  })

  it('never deletes anything outside its folder', async () => {
    const root = join(dir, 'uploads')
    const outside = join(dir, 'secret.txt')
    writeFileSync(outside, 'keep')
    await new LocalImageStorage(root).remove('/uploads/../secret.txt')
    expect(existsSync(outside)).toBe(true)
  })
})

describe('createImageStorage', () => {
  it('uses Supabase only when it is configured', () => {
    expect(createImageStorage({})).toBeInstanceOf(LocalImageStorage)
    const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SECRET_KEY: 'key' }
    expect(createImageStorage(env)).toBeInstanceOf(SupabaseImageStorage)
  })

  it('refuses to start with half of the settings', () => {
    expect(() => createImageStorage({ SUPABASE_URL: 'https://x.supabase.co' })).toThrow(/SUPABASE_SECRET_KEY/)
  })
})
