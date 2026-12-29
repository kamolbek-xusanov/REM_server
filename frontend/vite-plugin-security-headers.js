import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnv } from 'vite'

// false: the browser only reports problems in the console. true: the browser blocks what the policy forbids.
const ENFORCE_CSP = false

const PERMISSIONS_POLICY = 'camera=(), microphone=(), payment=(), usb=(), geolocation=(self)'

const GOOGLE_SIGN_IN = 'https://accounts.google.com/gsi/'

export function inlineScriptHashes(html) {
  return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
    (match) => `'sha256-${createHash('sha256').update(match[1]).digest('base64')}'`,
  )
}

export function buildCsp({ apiOrigin, scriptHashes }) {
  const directives = {
    'default-src': ["'self'"],
    'script-src': ["'self'", ...scriptHashes, `${GOOGLE_SIGN_IN}client`],
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', `${GOOGLE_SIGN_IN}style`],
    'font-src': ["'self'", 'https://fonts.gstatic.com'],
    'img-src': ["'self'", 'data:', 'blob:', apiOrigin, 'https://*.supabase.co', 'https://tile.openstreetmap.org'],
    'connect-src': ["'self'", apiOrigin, 'https://nominatim.openstreetmap.org', GOOGLE_SIGN_IN],
    'frame-src': [GOOGLE_SIGN_IN],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  }
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(' ')}`)
    .join('; ')
}

export function buildHeadersFile({ apiOrigin, scriptHashes, enforce = ENFORCE_CSP }) {
  const cspName = enforce ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only'
  return [
    '/*',
    `  ${cspName}: ${buildCsp({ apiOrigin, scriptHashes })}`,
    '  X-Content-Type-Options: nosniff',
    '  X-Frame-Options: DENY',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    `  Permissions-Policy: ${PERMISSIONS_POLICY}`,
    '',
  ].join('\n')
}

function apiOriginFrom(value) {
  try {
    return new URL(value).origin
  } catch {
    throw new Error(`VITE_API_URL is not a valid URL: "${value}"`)
  }
}

export function securityHeaders() {
  let config

  return {
    name: 'uytop-security-headers',
    apply: 'build',
    configResolved(resolved) {
      config = resolved
    },
    closeBundle() {
      const env = loadEnv(config.mode, config.envDir || config.root, 'VITE_')
      if (!env.VITE_API_URL) {
        config.logger.warn('[security-headers] VITE_API_URL is not set: the policy allows http://localhost:3000 only')
      }
      const apiOrigin = apiOriginFrom(env.VITE_API_URL || 'http://localhost:3000')
      const outDir = join(config.root, config.build.outDir)
      const scriptHashes = inlineScriptHashes(readFileSync(join(outDir, 'index.html'), 'utf8'))
      writeFileSync(join(outDir, '_headers'), buildHeadersFile({ apiOrigin, scriptHashes }))
    },
  }
}
