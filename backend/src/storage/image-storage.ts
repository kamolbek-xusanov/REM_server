export type ImageFolder = 'properties' | 'avatars'

/** Where uploaded photos live. The rest of the app only knows this class, not the actual service. */
export abstract class ImageStorage {
  /** Stores a WebP image and returns the address to keep in the database. */
  abstract save(folder: ImageFolder, image: Buffer): Promise<string>

  /** Deletes a stored image. Never throws: a leftover file must not break the user's request. */
  abstract remove(url: string | null): Promise<void>
}
