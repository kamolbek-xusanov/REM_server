import { randomUUID } from 'crypto'
import { mkdir, unlink, writeFile } from 'fs/promises'
import { join, resolve, sep } from 'path'
import { ImageFolder, ImageStorage } from './image-storage.js'

const URL_PREFIX = '/uploads/'

/** Keeps photos in a folder on the server. For development: most free hosts wipe the disk on restart. */
export class LocalImageStorage extends ImageStorage {
  constructor(private readonly root = join(process.cwd(), 'uploads')) {
    super()
  }

  async save(folder: ImageFolder, image: Buffer) {
    const name = `${randomUUID()}.webp`
    await mkdir(join(this.root, folder), { recursive: true })
    await writeFile(join(this.root, folder, name), image)
    return `${URL_PREFIX}${folder}/${name}`
  }

  async remove(url: string | null) {
    if (!url?.startsWith(URL_PREFIX)) return
    const path = resolve(this.root, url.slice(URL_PREFIX.length))
    if (!path.startsWith(resolve(this.root) + sep)) return
    await unlink(path).catch(() => {})
  }
}
