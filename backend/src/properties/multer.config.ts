import { BadRequestException } from '@nestjs/common'
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface.js'
import { mkdirSync } from 'fs'
import { diskStorage } from 'multer'
import { uploadFilename } from '../common/upload/image-types.js'

const UPLOAD_DIR = './uploads'
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp']

mkdirSync(UPLOAD_DIR, { recursive: true })

export const multerOptions: MulterOptions = {
  storage: diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
      cb(null, uploadFilename(file.mimetype))
    },
  }),

  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new BadRequestException('Faqat jpeg, png yoki webp rasm yuklash mumkin'), false)
    }
    cb(null, true)
  },

  limits: { fileSize: 5 * 1024 * 1024 },
}
