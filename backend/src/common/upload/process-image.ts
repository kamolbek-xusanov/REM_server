import { BadRequestException } from '@nestjs/common'
import sharp from 'sharp'
import { isRealImage } from './verify-image.js'

// The free server has little memory: no cache, one image thread, and no giant pictures.
sharp.cache(false)
sharp.concurrency(1)
const MAX_PIXELS = 50_000_000
const QUALITY = 80

export const PROPERTY_IMAGE_SIZE = 1600
export const AVATAR_SIZE = 512

/**
 * Checks the upload and turns it into a small WebP that fits into `maxSize` x `maxSize`.
 * Re-encoding also drops the metadata, such as the GPS position a phone writes into a photo.
 */
export async function processImage(file: Buffer, maxSize: number) {
  if (!isRealImage(file)) {
    throw new BadRequestException('File is not a valid image')
  }
  try {
    return await sharp(file, { limitInputPixels: MAX_PIXELS })
      .rotate() // applies the phone's orientation before the metadata is dropped
      .resize({ width: maxSize, height: maxSize, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toBuffer()
  } catch {
    throw new BadRequestException('File is not a valid image')
  }
}
