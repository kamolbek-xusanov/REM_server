import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { isRealImage } from './verify-image.js'

describe('isRealImage', () => {
  let dir: string

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'uytop-img-'))
  })

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  const make = (name: string, bytes: Buffer) => {
    const path = join(dir, name)
    writeFileSync(path, bytes)
    return path
  }

  it('accepts jpeg, png and webp signatures', async () => {
    const jpeg = make('a.jpg', Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))
    const png = make('a.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))
    const webp = make('a.webp', Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]))

    expect(await isRealImage(jpeg)).toBe(true)
    expect(await isRealImage(png)).toBe(true)
    expect(await isRealImage(webp)).toBe(true)
  })

  it('rejects files that only pretend to be images', async () => {
    const fake = make('fake.jpg', Buffer.from('<?php echo 1; ?>'))
    expect(await isRealImage(fake)).toBe(false)
  })
})
