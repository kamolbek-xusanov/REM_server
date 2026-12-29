import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcrypt'
import type { User } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service.js'
import { RegisterDto } from './dto/register.dto.js'
import { LoginDto } from './dto/login.dto.js'
import { GoogleLoginDto } from './dto/google-login.dto.js'
import { GoogleTokenVerifier } from './google-token.verifier.js'

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private google: GoogleTokenVerifier,
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, password } = registerDto

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      throw new ConflictException('Email already exists')
    }

    const hash = await bcrypt.hash(password, 10)
    const user = await this.prisma.user.create({
      data: {
        fullName: registerDto.fullName,
        email: registerDto.email,
        phone: registerDto.phone,
        passwordHash: hash,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        role: true,
        createdAt: true,
      },
    })

    return user
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto

    const user = await this.prisma.user.findUnique({
      where: { email },
    })

    const ok = await bcrypt.compare(password, user?.passwordHash ?? '')

    if (!user || !ok) {
      throw new UnauthorizedException('Invalid credentials')
    }

    return this.createSession(user)
  }

  async loginWithGoogle({ credential, password }: GoogleLoginDto) {
    const profile = await this.google.verify(credential)

    const linkedUser = await this.prisma.user.findUnique({ where: { googleId: profile.googleId } })
    if (linkedUser) return this.createSession(linkedUser)

    const existingUser = await this.findByEmail(profile.email)
    if (!existingUser) {
      return this.createSession(await this.prisma.user.create({ data: profile }))
    }

    if (existingUser.googleId) {
      throw new ConflictException('Email is linked to another Google account')
    }
    const isAdmin = existingUser.role === 'ADMIN'
    if (isAdmin) await this.confirmPassword(existingUser, password)

    // Google proves who owns the address, registration does not. The old password may belong to somebody
    // who registered this address first, so it stops working.
    const user = await this.prisma.user.update({
      where: { id: existingUser.id },
      data: { googleId: profile.googleId, ...(!isAdmin && { passwordHash: null }) },
    })
    return this.createSession(user)
  }

  async me(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        role: true,
        createdAt: true,
      },
    })

    if (!user) {
      throw new UnauthorizedException('User not found')
    }

    return user
  }

  // An admin account may have been opened with an address that belongs to somebody else.
  // Its password is asked once, so that person cannot become an admin through Google.
  private async confirmPassword(user: User, password?: string) {
    if (!password) {
      throw new ConflictException({
        statusCode: 409,
        error: 'Conflict',
        message: 'Enter the password of this account once to link it with Google',
        code: 'PASSWORD_REQUIRED',
      })
    }
    if (!(await bcrypt.compare(password, user.passwordHash ?? ''))) {
      throw new UnauthorizedException('Invalid credentials')
    }
  }

  // The database search treats "_" as any character, so the result is compared once more.
  private async findByEmail(email: string) {
    const users = await this.prisma.user.findMany({
      where: { email: { equals: email, mode: 'insensitive' } },
    })
    return users.find((user) => user.email.toLowerCase() === email.toLowerCase())
  }

  private createSession(user: User) {
    return {
      accessToken: this.jwtService.sign({ sub: user.id, email: user.email, role: user.role }),
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        role: user.role,
      },
    }
  }
}
