const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export function isRealImage(file: Buffer) {
  const jpeg = file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff
  const png = file.subarray(0, 8).equals(PNG)
  const webp = file.subarray(0, 4).toString('latin1') === 'RIFF' && file.subarray(8, 12).toString('latin1') === 'WEBP'
  return jpeg || png || webp
}
