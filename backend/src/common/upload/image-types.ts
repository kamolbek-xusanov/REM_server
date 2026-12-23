const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

export function imageExtension(mimetype: string) {
  return IMAGE_EXTENSIONS[mimetype] ?? null
}

export function uploadFilename(mimetype: string) {
  const extension = imageExtension(mimetype)
  if (!extension) {
    throw new Error(`Unsupported image type: ${mimetype}`)
  }
  const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
  return `${unique}${extension}`
}
