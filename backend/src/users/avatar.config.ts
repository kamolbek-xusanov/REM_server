import { BadRequestException } from '@nestjs/common'
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface.js'
import { mkdirSync } from 'fs'
import { diskStorage } from 'multer'
import { uploadFilename } from '../common/upload/image-types.js'

export const AVATAR_DIR = './uploads/avatars'
export const AVATAR_URL_PREFIX = '/uploads/avatars/'
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp']

mkdirSync(AVATAR_DIR, { recursive: true })

export const avatarOptions: MulterOptions = {
  storage: diskStorage({
    destination: AVATAR_DIR,
    filename: (_req, file, cb) => {
      cb(null, uploadFilename(file.mimetype))
    },
  }),
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new BadRequestException('Faqat jpeg, png yoki webp rasm yuklash mumkin'), false)
    }
    cb(null, true)
  },
  limits: { fileSize: 3 * 1024 * 1024 },
}
