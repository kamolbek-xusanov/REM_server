import type { RequestHandler } from 'express'
import helmet from 'helmet'

// Swagger UI is mounted at "api" in main.ts: the UI, "api-json" and "api-yaml" live under this prefix.
const DOCS_PATH = /^\/api(-json|-yaml)?(\/|$)/

const apiHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
  },
})

const docsHeaders = helmet({
  contentSecurityPolicy: {
    directives: { frameAncestors: ["'none'"], upgradeInsecureRequests: null },
  },
})

export const securityHeaders = (): RequestHandler => (req, res, next) =>
  (DOCS_PATH.test(req.path) ? docsHeaders : apiHeaders)(req, res, next)
