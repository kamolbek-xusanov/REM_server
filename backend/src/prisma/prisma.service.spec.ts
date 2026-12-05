import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { PrismaService } from './prisma.service.js'

describe('PrismaService', () => {
  it('can be created by the container', async () => {
    const moduleRef = await Test.createTestingModule({ providers: [PrismaService] }).compile()
    expect(moduleRef.get(PrismaService)).toBeDefined()
  })
})
