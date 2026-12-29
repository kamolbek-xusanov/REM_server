import { BadRequestException } from '@nestjs/common'
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface.js'
import { memoryStorage } from 'multer'

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp']

/** The file stays in memory: it is compressed first and only then stored. */
export const imageUploadOptions = (maxMegabytes: number): MulterOptions => ({
  storage: memoryStorage(),
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new BadRequestException('Faqat jpeg, png yoki webp rasm yuklash mumkin'), false)
    }
    cb(null, true)
  },
  limits: { fileSize: maxMegabytes * 1024 * 1024, files: 1 },
})
