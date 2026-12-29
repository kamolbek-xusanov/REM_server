import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcrypt'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthService } from './auth.service.js'

const googleProfile = { googleId: 'g-1', email: 'ali_v@gmail.com', fullName: 'Ali Valiyev' }

const account = (over: object = {}) => ({
  id: 7,
  fullName: 'Ali',
  email: 'ali_v@gmail.com',
  passwordHash: bcrypt.hashSync('secret1', 4),
  googleId: null,
  phone: null,
  avatarUrl: null,
  role: 'USER',
  createdAt: new Date(),
  ...over,
})

describe('AuthService Google sign-in', () => {
  const user = { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() }
  const verify = vi.fn()
  const jwt = new JwtService({ secret: 'test-secret' })
  let service: AuthService

  beforeEach(() => {
    vi.resetAllMocks()
    verify.mockResolvedValue(googleProfile)
    user.findUnique.mockResolvedValue(null)
    user.findMany.mockResolvedValue([])
    user.create.mockImplementation(({ data }) => Promise.resolve(account({ passwordHash: null, ...data })))
    user.update.mockImplementation(({ data }) => Promise.resolve(account(data)))
    service = new AuthService({ user } as never, jwt, { verify } as never)
  })

  it('creates an account without a password for a new person', async () => {
    const session = await service.loginWithGoogle({ credential: 't' })

    expect(user.create).toHaveBeenCalledWith({ data: googleProfile })
    expect(jwt.verify(session.accessToken)).toMatchObject({ sub: 7, role: 'USER' })
    expect(session.user).not.toHaveProperty('passwordHash')
    expect(session.user).not.toHaveProperty('googleId')
  })

  it('finds a linked account by the Google id, even when its email differs', async () => {
    user.findUnique.mockResolvedValue(account({ googleId: 'g-1', email: 'old@mail.com' }))

    const session = await service.loginWithGoogle({ credential: 't' })

    expect(session.user.email).toBe('old@mail.com')
    expect(user.create).not.toHaveBeenCalled()
    expect(user.update).not.toHaveBeenCalled()
  })

  it('links an existing account without a password and turns its old password off', async () => {
    user.findMany.mockResolvedValue([account({ email: 'Ali_V@gmail.com' })])

    const session = await service.loginWithGoogle({ credential: 't' })

    expect(user.update).toHaveBeenCalledWith({ where: { id: 7 }, data: { googleId: 'g-1', passwordHash: null } })
    expect(user.create).not.toHaveBeenCalled()
    expect(session.user.id).toBe(7)
  })

  it('asks for the password before linking an admin account', async () => {
    user.findMany.mockResolvedValue([account({ role: 'ADMIN' })])

    await expect(service.loginWithGoogle({ credential: 't' })).rejects.toMatchObject({
      status: 409,
      response: { code: 'PASSWORD_REQUIRED' },
    })
    await expect(service.loginWithGoogle({ credential: 't', password: 'wrong' })).rejects.toMatchObject({ status: 401 })
    expect(user.update).not.toHaveBeenCalled()
    expect(user.create).not.toHaveBeenCalled()
  })

  it('links an admin account when the password is right, and keeps the password', async () => {
    user.findMany.mockResolvedValue([account({ role: 'ADMIN' })])

    const session = await service.loginWithGoogle({ credential: 't', password: 'secret1' })

    expect(user.update).toHaveBeenCalledWith({ where: { id: 7 }, data: { googleId: 'g-1' } })
    expect(session.user.id).toBe(7)
  })

  it('does not replace another linked Google account', async () => {
    user.findMany.mockResolvedValue([account({ googleId: 'g-2' })])

    await expect(service.loginWithGoogle({ credential: 't', password: 'secret1' })).rejects.toMatchObject({
      status: 409,
      response: { message: 'Email is linked to another Google account' },
    })
    expect(user.update).not.toHaveBeenCalled()
  })

  it('ignores a similar email that only matches the "_" wildcard', async () => {
    user.findMany.mockResolvedValue([account({ id: 9, email: 'alixv@gmail.com' })])

    await service.loginWithGoogle({ credential: 't' })

    expect(user.create).toHaveBeenCalled()
  })

  it('refuses a password login for an account that has only Google', async () => {
    user.findUnique.mockResolvedValue(account({ passwordHash: null, googleId: 'g-1' }))

    await expect(service.login({ email: 'ali_v@gmail.com', password: 'x' })).rejects.toMatchObject({ status: 401 })
  })
})
