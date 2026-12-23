import { describe, expect, it } from 'vitest'
import { imageExtension, uploadFilename } from './image-types.js'

describe('imageExtension', () => {
  it('maps allowed image types to a fixed extension', () => {
    expect(imageExtension('image/jpeg')).toBe('.jpg')
    expect(imageExtension('image/png')).toBe('.png')
    expect(imageExtension('image/webp')).toBe('.webp')
  })

  it('returns null for anything else', () => {
    expect(imageExtension('text/html')).toBeNull()
    expect(imageExtension('image/svg+xml')).toBeNull()
    expect(imageExtension('')).toBeNull()
  })
})

describe('uploadFilename', () => {
  it('builds the name from the image type only', () => {
    expect(uploadFilename('image/jpeg')).toMatch(/^\d+-\d+\.jpg$/)
    expect(uploadFilename('image/png')).toMatch(/^\d+-\d+\.png$/)
  })

  it('refuses types that are not images', () => {
    expect(() => uploadFilename('text/html')).toThrow()
  })
})
