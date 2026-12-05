import { open } from 'fs/promises'

export async function isRealImage(path: string) {
  const handle = await open(path, 'r')
  try {
    const buf = Buffer.alloc(12)
    await handle.read(buf, 0, 12, 0)
    const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
    const png = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    const webp = buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP'
    return jpeg || png || webp
  } finally {
    await handle.close()
  }
}
