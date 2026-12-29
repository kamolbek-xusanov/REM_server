import { Global, Logger, Module } from '@nestjs/common'
import { ImageStorage } from './image-storage.js'
import { LocalImageStorage } from './local-image-storage.js'
import { SupabaseImageStorage } from './supabase-image-storage.js'

export function createImageStorage(env: NodeJS.ProcessEnv = process.env): ImageStorage {
  const url = env.SUPABASE_URL?.trim()
  // A key pasted into a host's settings form can pick up a line break in the middle.
  const key = env.SUPABASE_SECRET_KEY?.replace(/\s+/g, '')

  if (url && key) {
    return new SupabaseImageStorage({ url, key, bucket: env.SUPABASE_BUCKET?.trim() || 'images' })
  }
  if (url || key) {
    throw new Error('Set both SUPABASE_URL and SUPABASE_SECRET_KEY, or neither of them')
  }
  new Logger('StorageModule').warn('Supabase is not set: photos go to the local "uploads" folder')
  return new LocalImageStorage()
}

@Global()
@Module({
  providers: [{ provide: ImageStorage, useFactory: () => createImageStorage() }],
  exports: [ImageStorage],
})
export class StorageModule {}
