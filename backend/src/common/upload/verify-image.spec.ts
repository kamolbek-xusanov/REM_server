import { describe, expect, it } from 'vitest'
import { isRealImage } from './verify-image.js'

describe('isRealImage', () => {
  it('accepts jpeg, png and webp signatures', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
    const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')])

    expect(isRealImage(jpeg)).toBe(true)
    expect(isRealImage(png)).toBe(true)
    expect(isRealImage(webp)).toBe(true)
  })

  it('rejects files that only pretend to be images', () => {
    expect(isRealImage(Buffer.from('<?php echo 1; ?>'))).toBe(false)
    expect(isRealImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe(false)
    expect(isRealImage(Buffer.alloc(0))).toBe(false)
  })
})
