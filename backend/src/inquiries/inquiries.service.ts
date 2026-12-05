import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'
import { CreateInquiryDto } from './dto/create-inquiry.dto.js'

@Injectable()
export class InquiriesService {
  constructor(private prisma: PrismaService) {}

  async create(senderId: number, propertyId: number, dto: CreateInquiryDto) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
    })

    if (!property || property.status !== 'APPROVED') {
      throw new NotFoundException('Property not found')
    }

    if (property.ownerId === senderId) {
      throw new BadRequestException('You cannot send an inquiry to your own property')
    }

    return this.prisma.inquiry.create({
      data: {
        message: dto.message,
        phone: dto.phone,
        senderId,
        propertyId,
      },
    })
  }

  async findMine(senderId: number) {
    return this.prisma.inquiry.findMany({
      where: { senderId },
      orderBy: { createdAt: 'desc' },
      include: {
        property: { select: { id: true, title: true } },
      },
    })
  }

  async findReceived(ownerId: number) {
    return this.prisma.inquiry.findMany({
      where: { property: { ownerId } },
      orderBy: { createdAt: 'desc' },
      include: {
        property: { select: { id: true, title: true } },
        sender: { select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true } },
      },
    })
  }

  async unreadCount(ownerId: number) {
    const count = await this.prisma.inquiry.count({
      where: { readAt: null, property: { ownerId } },
    })
    return { count }
  }

  async markRead(ownerId: number, id: number) {
    const inquiry = await this.prisma.inquiry.findUnique({
      where: { id },
      include: { property: { select: { ownerId: true } } },
    })

    if (!inquiry || inquiry.property.ownerId !== ownerId) {
      throw new NotFoundException('Inquiry not found')
    }

    return this.prisma.inquiry.update({
      where: { id },
      data: { readAt: inquiry.readAt ?? new Date() },
    })
  }

  async markAllRead(ownerId: number) {
    const result = await this.prisma.inquiry.updateMany({
      where: { readAt: null, property: { ownerId } },
      data: { readAt: new Date() },
    })
    return { updated: result.count }
  }
}
