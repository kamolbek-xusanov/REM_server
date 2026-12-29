import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface.js'

const SITE_ORIGINS = ['https://remserver.netlify.app', 'http://localhost:5173']

// CORS_ORIGIN adds more addresses, for example a custom domain. It never removes the site itself.
export function corsOptions(extraOrigins = process.env.CORS_ORIGIN): CorsOptions {
  const extra = (extraOrigins ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
  return { origin: [...new Set([...SITE_ORIGINS, ...extra])], credentials: true }
}
