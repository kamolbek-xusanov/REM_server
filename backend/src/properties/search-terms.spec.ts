import { describe, expect, it } from 'vitest'
import { cityVariants, normalizeText, searchTerms } from './search-terms.js'

describe('normalizeText', () => {
  it('lowercases and unifies apostrophes', () => {
    expect(normalizeText('  Farg\u02bbona  ')).toBe("farg'ona")
    expect(normalizeText('Ko\u2018cha')).toBe("ko'cha")
  })
})

describe('searchTerms', () => {
  it('splits a query into terms and adds known aliases', () => {
    const terms = searchTerms('Tashkent 3')
    expect(terms.map((t) => t.term)).toEqual(['tashkent', '3'])
    expect(terms[0].variants).toEqual(['tashkent', 'toshkent'])
    expect(terms[1].variants).toEqual(['3'])
  })

  it('understands Russian city and category names', () => {
    expect(searchTerms('Самарканд')[0].variants).toContain('samarqand')
    expect(searchTerms('квартира')[0].variants).toContain('kvartira')
  })

  it('keeps at most six terms', () => {
    expect(searchTerms('a b c d e f g h')).toHaveLength(6)
  })

  it('returns nothing for an empty query', () => {
    expect(searchTerms('   ')).toEqual([])
  })
})

describe('cityVariants', () => {
  it('maps English city names to the stored spelling', () => {
    expect(cityVariants('Samarkand')).toEqual(['samarkand', 'samarqand'])
  })

  it('keeps unknown names as they are', () => {
    expect(cityVariants('Qarshi')).toEqual(['qarshi'])
  })
})
