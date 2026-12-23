/* eslint-disable no-script-url -- these tests feed hostile URLs on purpose */
import { describe, expect, it } from 'vitest'
import { safeImageUrl, telHref } from './safe-url'

const BASE = 'http://localhost:3000'

describe('safeImageUrl', () => {
  it('prefixes server paths with the API address', () => {
    expect(safeImageUrl('/uploads/a.jpg', BASE)).toBe('http://localhost:3000/uploads/a.jpg')
    expect(safeImageUrl('/uploads/avatars/b.png', BASE)).toBe('http://localhost:3000/uploads/avatars/b.png')
  })

  it('keeps ordinary http and https addresses', () => {
    expect(safeImageUrl('https://cdn.example.com/a.jpg', BASE)).toBe('https://cdn.example.com/a.jpg')
    expect(safeImageUrl('http://example.com/a.jpg', BASE)).toBe('http://example.com/a.jpg')
  })

  it('rejects script and data schemes in any spelling', () => {
    expect(safeImageUrl('javascript:alert(1)', BASE)).toBe('')
    expect(safeImageUrl('JaVaScRiPt:alert(1)', BASE)).toBe('')
    expect(safeImageUrl(' java\nscript:alert(1)', BASE)).toBe('')
    expect(safeImageUrl('data:text/html,<script>alert(1)</script>', BASE)).toBe('')
    expect(safeImageUrl('vbscript:msgbox(1)', BASE)).toBe('')
    expect(safeImageUrl('ftp://example.com/a.jpg', BASE)).toBe('')
  })

  it('rejects protocol-relative and backslash tricks', () => {
    expect(safeImageUrl('//evil.example/a.jpg', BASE)).toBe('')
    expect(safeImageUrl('/\\evil.example/a.jpg', BASE)).toBe('')
    expect(safeImageUrl('uploads/a.jpg', BASE)).toBe('')
  })

  it('returns an empty string for missing or non-string values', () => {
    expect(safeImageUrl('', BASE)).toBe('')
    expect(safeImageUrl('   ', BASE)).toBe('')
    expect(safeImageUrl(null, BASE)).toBe('')
    expect(safeImageUrl(undefined, BASE)).toBe('')
    expect(safeImageUrl({ toString: () => '/x' }, BASE)).toBe('')
  })
})

describe('telHref', () => {
  it('builds a dialable link from common phone formats', () => {
    expect(telHref('+998 90 123-45-67')).toBe('tel:+998901234567')
    expect(telHref('(90) 123 45 67')).toBe('tel:901234567')
  })

  it('leaves nothing but digits and a leading plus, whatever surrounds them', () => {
    const hostile = [
      '+998901234567<script>alert(1)</script>',
      '90 123 45 67;ext=1',
      '+998901234567" onclick="alert(1)',
      '+998901234567\nBCC: x',
    ]
    for (const value of hostile) {
      expect(telHref(value)).toMatch(/^tel:\+?\d+$/)
    }
    expect(telHref('+1;phone-context=evil.example')).toBe('')
  })

  it('refuses values that are not phone numbers', () => {
    expect(telHref('javascript:alert(1)')).toBe('')
    expect(telHref('abc')).toBe('')
    expect(telHref('123')).toBe('')
    expect(telHref('1'.repeat(16))).toBe('')
    expect(telHref('')).toBe('')
    expect(telHref(null)).toBe('')
    expect(telHref(undefined)).toBe('')
  })
})
