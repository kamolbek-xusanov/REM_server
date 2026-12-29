import type { ServeStaticModuleOptions } from '@nestjs/serve-static'
import { join } from 'path'
import { setUploadHeaders } from './upload-headers.js'

const serveRoot = '/uploads'
const serveStaticOptions = { setHeaders: setUploadHeaders }

/** Folders behind "/uploads". A photo missing from the first one is looked up in the second. */
export function uploadFolders(root = process.cwd()): ServeStaticModuleOptions[] {
  return [
    {
      // Photos of the demo listings come with the code, so a host that wipes its disk keeps them.
      rootPath: join(root, 'prisma', 'seed-assets'),
      serveRoot,
      exclude: ['/uploads/{*path}'],
      serveStaticOptions,
    },
    { rootPath: join(root, 'uploads'), serveRoot, serveStaticOptions },
  ]
}
