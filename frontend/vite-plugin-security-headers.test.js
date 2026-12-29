import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildCsp, buildHeadersFile, inlineScriptHashes, securityHeaders } from './vite-plugin-security-headers'

const HASH_OF_ALERT_1 = "'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='"
const API = 'https://api.example.com'

describe('inlineScriptHashes', () => {
  it('hashes inline scripts and ignores the ones loaded from a file', () => {
    const html = '<script>alert(1)</script><script type="module" crossorigin src="/assets/a.js"></script>'
    expect(inlineScriptHashes(html)).toEqual([HASH_OF_ALERT_1])
  })

  it('returns nothing when there is no inline script', () => {
    expect(inlineScriptHashes('<script src="/a.js"></script>')).toEqual([])
  })
})

describe('buildCsp', () => {
  const csp = buildCsp({ apiOrigin: API, scriptHashes: [HASH_OF_ALERT_1] })
  const directive = (name) => csp.split('; ').find((part) => part.startsWith(`${name} `)) ?? ''

  it('allows scripts only from the site itself, the hashed inline script and Google sign-in', () => {
    expect(directive('script-src')).toBe(`script-src 'self' ${HASH_OF_ALERT_1} https://accounts.google.com/gsi/client`)
  })

  it('allows the services the frontend really uses and nothing wider', () => {
    expect(directive('connect-src')).toBe(
      `connect-src 'self' ${API} https://nominatim.openstreetmap.org https://accounts.google.com/gsi/`,
    )
    expect(directive('frame-src')).toBe('frame-src https://accounts.google.com/gsi/')
    expect(directive('img-src')).toContain(`${API} https://*.supabase.co https://tile.openstreetmap.org`)
    expect(directive('img-src')).toContain('blob:')
    expect(directive('style-src')).toContain('https://fonts.googleapis.com')
    expect(directive('font-src')).toBe("font-src 'self' https://fonts.gstatic.com")
  })

  it('forbids plugins, framing and base tag tricks', () => {
    expect(directive('object-src')).toBe("object-src 'none'")
    expect(directive('frame-ancestors')).toBe("frame-ancestors 'none'")
    expect(directive('base-uri')).toBe("base-uri 'self'")
    expect(directive('form-action')).toBe("form-action 'self'")
  })

  it('has no eval, no wildcards and no bare scheme sources', () => {
    expect(csp).not.toContain('unsafe-eval')
    expect(csp).not.toMatch(/(^|\s)\*(\s|;|$)/)
    expect(csp).not.toMatch(/(^|\s)https?:(\s|;|$)/)
    expect(directive('script-src')).not.toContain('unsafe-inline')
  })
})

describe('buildHeadersFile', () => {
  const input = { apiOrigin: API, scriptHashes: [HASH_OF_ALERT_1] }

  it('only reports violations until enforcing is switched on', () => {
    expect(buildHeadersFile({ ...input, enforce: false })).toContain('\n  Content-Security-Policy-Report-Only: ')
    const enforcing = buildHeadersFile({ ...input, enforce: true })
    expect(enforcing).toContain('\n  Content-Security-Policy: ')
    expect(enforcing).not.toContain('Report-Only')
  })

  it('adds the other browser protections and keeps geolocation for the map', () => {
    const file = buildHeadersFile(input)
    expect(file.startsWith('/*\n')).toBe(true)
    expect(file).toContain('  X-Content-Type-Options: nosniff\n')
    expect(file).toContain('  X-Frame-Options: DENY\n')
    expect(file).toContain('  Referrer-Policy: strict-origin-when-cross-origin\n')
    expect(file).toMatch(/Permissions-Policy: .*geolocation=\(self\)/)
    expect(file).toMatch(/Permissions-Policy: .*camera=\(\)/)
  })
})

describe('securityHeaders plugin', () => {
  let root
  const logged = []
  const run = () => {
    const plugin = securityHeaders()
    plugin.configResolved({
      root,
      envDir: root,
      mode: 'production',
      build: { outDir: 'dist' },
      logger: { warn: (message) => logged.push(message) },
    })
    plugin.closeBundle()
    return readFileSync(join(root, 'dist', '_headers'), 'utf8')
  }

  beforeEach(() => {
    delete process.env.VITE_API_URL
    logged.length = 0
    root = mkdtempSync(join(tmpdir(), 'uytop-headers-'))
    mkdirSync(join(root, 'dist'))
    writeFileSync(
      join(root, 'dist', 'index.html'),
      '<html><script>alert(1)</script><script src="/a.js"></script></html>',
    )
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('writes dist/_headers using the API address and the real inline script hash', () => {
    writeFileSync(join(root, '.env.production'), 'VITE_API_URL=https://api.example.com/\n')
    const file = run()
    expect(file).toContain(`connect-src 'self' ${API} https://nominatim.openstreetmap.org`)
    expect(file).toContain(`script-src 'self' ${HASH_OF_ALERT_1}`)
    expect(logged).toEqual([])
  })

  it('takes the API address from the build environment too', () => {
    process.env.VITE_API_URL = 'https://backend.example.org:8443/v1'
    expect(run()).toContain("connect-src 'self' https://backend.example.org:8443 ")
    delete process.env.VITE_API_URL
  })

  it('warns when the API address is missing', () => {
    expect(run()).toContain('http://localhost:3000')
    expect(logged).toHaveLength(1)
  })

  it('fails the build when the API address is not a URL', () => {
    writeFileSync(join(root, '.env.production'), 'VITE_API_URL=not a url\n')
    expect(run).toThrow(/VITE_API_URL/)
  })
})
