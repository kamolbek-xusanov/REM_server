import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  engine: 'classic',
  datasource: {
    // Migrations take a database lock, which gets stuck behind the pooler. The CLI connects directly;
    // only this file changes the host, the app itself keeps using the pooler.
    url: env('DATABASE_URL').replace('@pooled.db.prisma.io', '@db.prisma.io'),
  },
})
