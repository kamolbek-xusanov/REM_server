import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { UpdateUserDto } from './dto/update-user.dto.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { AVATAR_SIZE, processImage } from '../common/upload/process-image.js'
import { ImageStorage } from '../storage/image-storage.js'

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
  constructor(
    private prisma: PrismaService,
    private storage: ImageStorage,
  ) {}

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

    const current = await this.findMe(userId)
    const avatarUrl = await this.storage.save('avatars', await processImage(file.buffer, AVATAR_SIZE))

    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data: { avatarUrl },
        select: userSelect,
      })
      await this.storage.remove(current.avatarUrl)
      return user
    } catch (error) {
      await this.storage.remove(avatarUrl)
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
    await this.storage.remove(current.avatarUrl)
    return user
  }
}
