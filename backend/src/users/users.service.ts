import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { unlink } from 'fs/promises'
import { join } from 'path'
import { UpdateUserDto } from './dto/update-user.dto.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { AVATAR_URL_PREFIX } from './avatar.config.js'
import { isRealImage } from '../common/upload/verify-image.js'

const userSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  avatarUrl: true,
  role: true,
  createdAt: true,
} as const

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findMe(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: userSelect,
    })

    if (!user) {
      throw new NotFoundException('User not found')
    }

    return user
  }

  async updateMe(userId: number, updateUserDto: UpdateUserDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: updateUserDto,
      select: userSelect,
    })
  }

  async setAvatar(userId: number, file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Image file is required')
    }

    try {
      if (!(await isRealImage(file.path))) {
        throw new BadRequestException('File is not a valid image')
      }
      const current = await this.findMe(userId)
      const user = await this.prisma.user.update({
        where: { id: userId },
        data: { avatarUrl: AVATAR_URL_PREFIX + file.filename },
        select: userSelect,
      })
      await this.removeFile(current.avatarUrl)
      return user
    } catch (error) {
      await unlink(file.path).catch(() => {})
      throw error
    }
  }

  async removeAvatar(userId: number) {
    const current = await this.findMe(userId)
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: null },
      select: userSelect,
    })
    await this.removeFile(current.avatarUrl)
    return user
  }

  private async removeFile(url: string | null) {
    if (url?.startsWith(AVATAR_URL_PREFIX)) {
      await unlink(join(process.cwd(), url)).catch(() => {})
    }
  }
}
