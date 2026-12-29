import { BadRequestException } from '@nestjs/common'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { processImage } from './process-image.js'

const photo = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: '#884422', noise: { type: 'gaussian', mean: 120, sigma: 20 } },
  })

describe('processImage', () => {
  it('shrinks a large photo, keeps its proportions and makes the file smaller', async () => {
    const original = await photo(2400, 1200).jpeg({ quality: 95 }).toBuffer()
    const result = await processImage(original, 1600)
    expect(await sharp(result).metadata()).toMatchObject({ format: 'webp', width: 1600, height: 800 })
    expect(result.length).toBeLessThan(original.length / 2)
  })

  it('does not enlarge a small photo', async () => {
    const result = await processImage(await photo(300, 200).png().toBuffer(), 1600)
    expect(await sharp(result).metadata()).toMatchObject({ format: 'webp', width: 300, height: 200 })
  })

  it('turns a phone photo upright and removes its metadata', async () => {
    const original = await photo(400, 200)
      .jpeg()
      .withExif({ IFD0: { Make: 'Phone' } })
      .withMetadata({ orientation: 6 })
      .toBuffer()
    expect((await sharp(original).metadata()).exif).toBeDefined()
    const meta = await sharp(await processImage(original, 1600)).metadata()
    expect(meta).toMatchObject({ width: 200, height: 400 })
    expect(meta.exif).toBeUndefined()
  })

  it('refuses files that are not images and images that are broken', async () => {
    await expect(processImage(Buffer.from('<script>1</script>'), 1600)).rejects.toBeInstanceOf(BadRequestException)
    const broken = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])
    await expect(processImage(broken, 1600)).rejects.toBeInstanceOf(BadRequestException)
  })
})
