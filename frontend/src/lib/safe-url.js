const WEB_PROTOCOLS = ['http:', 'https:']

export function safeImageUrl(value, base) {
  if (typeof value !== 'string') return ''
  const url = value.trim()
  if (!url) return ''
  if (url.startsWith('/') && !url.startsWith('//') && !url.includes('\\')) return `${base}${url}`
  try {
    return WEB_PROTOCOLS.includes(new URL(url).protocol) ? url : ''
  } catch {
    return ''
  }
}

export function telHref(phone) {
  if (typeof phone !== 'string') return ''
  const kept = phone.replace(/[^\d+]/g, '')
  const digits = kept.replace(/\D/g, '')
  if (digits.length < 5 || digits.length > 15) return ''
  return `tel:${kept.startsWith('+') ? '+' : ''}${digits}`
}
