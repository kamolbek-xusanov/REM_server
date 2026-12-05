import { describe, expect, it } from 'vitest'
import dict from './dict'

describe('translation dictionary', () => {
  const entries = Object.entries(dict)

  it('has a non-empty text for every language', () => {
    const broken = entries.filter(
      ([, v]) => !Array.isArray(v) || v.length !== 3 || v.some((x) => typeof x !== 'string' || !x.trim()),
    )
    expect(broken.map(([k]) => k)).toEqual([])
  })

  it('uses the same placeholders in every language', () => {
    const placeholders = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',')
    const mismatched = entries.filter(([, v]) => new Set(v.map(placeholders)).size > 1)
    expect(mismatched.map(([k]) => k)).toEqual([])
  })

  it('does not repeat any key', () => {
    expect(entries.length).toBe(new Set(entries.map(([k]) => k)).size)
  })
})
