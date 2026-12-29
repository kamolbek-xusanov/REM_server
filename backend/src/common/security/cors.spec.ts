import { describe, expect, it } from 'vitest'
import { corsOptions } from './cors.js'

const site = ['https://remserver.netlify.app', 'http://localhost:5173']

describe('corsOptions', () => {
  it('always allows the site, even when CORS_ORIGIN names only another address', () => {
    expect(corsOptions('http://localhost:5173').origin).toEqual(site)
    expect(corsOptions('').origin).toEqual(site)
  })

  it('adds extra addresses and forgives spaces and a slash at the end', () => {
    expect(corsOptions(' https://uytop.uz/ , https://www.uytop.uz').origin).toEqual([
      ...site,
      'https://uytop.uz',
      'https://www.uytop.uz',
    ])
  })
})
