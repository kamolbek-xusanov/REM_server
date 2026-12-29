import { Logger, ServiceUnavailableException } from '@nestjs/common'
import { randomUUID } from 'crypto'
import { ImageFolder, ImageStorage } from './image-storage.js'

const TIMEOUT_MS = 15_000
// Every photo gets a new name, so browsers may keep it for a year. This saves traffic.
const CACHE_CONTROL = 'max-age=31536000'

export type SupabaseStorageOptions = { url: string; key: string; bucket: string }

/** Keeps photos in a public Supabase Storage bucket, over its REST API. */
export class SupabaseImageStorage extends ImageStorage {
  private readonly logger = new Logger(SupabaseImageStorage.name)
  private readonly objectUrl: string
  private readonly publicPrefix: string
  private readonly headers: Record<string, string>

  constructor(private readonly options: SupabaseStorageOptions) {
    super()
    this.objectUrl = `${new URL(options.url).origin}/storage/v1/object`
    this.publicPrefix = `${this.objectUrl}/public/${options.bucket}/`
    this.headers = { apikey: options.key, authorization: `Bearer ${options.key}` }
  }

  async save(folder: ImageFolder, image: Buffer) {
    const path = `${folder}/${randomUUID()}.webp`
    try {
      await this.send(`${this.objectUrl}/${this.options.bucket}/${path}`, {
        method: 'POST',
        headers: { ...this.headers, 'content-type': 'image/webp', 'cache-control': CACHE_CONTROL },
        body: new Uint8Array(image),
      })
    } catch (error) {
      this.logger.error(`Image upload failed: ${this.describe(error)}`)
      throw new ServiceUnavailableException('Image storage is not available, try again later')
    }
    return this.publicPrefix + path
  }

  async remove(url: string | null) {
    // Skips photos stored elsewhere, such as old "/uploads/..." ones.
    if (!url?.startsWith(this.publicPrefix)) return
    try {
      await this.send(`${this.objectUrl}/${this.options.bucket}`, {
        method: 'DELETE',
        headers: { ...this.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ prefixes: [url.slice(this.publicPrefix.length)] }),
      })
    } catch (error) {
      this.logger.warn(`Image was not deleted from storage: ${this.describe(error)}`)
    }
  }

  // An error about a bad header quotes the header, so the key must be cut out before logging.
  private describe(error: unknown) {
    return String(error).replaceAll(this.options.key, '[key]')
  }

  private async send(url: string, init: RequestInit) {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
    const body = await res.text()
    if (!res.ok) {
      throw new Error(`Supabase answered ${res.status}: ${body.slice(0, 200)}`)
    }
  }
}
