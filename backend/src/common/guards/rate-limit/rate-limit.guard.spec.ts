import { HttpException } from '@nestjs/common'
import type { ExecutionContext } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RATE_LIMIT_MAX_HITS, RATE_LIMIT_WINDOW_MS, RateLimitGuard } from './rate-limit.guard.js'

const contextFor = (ip: string, path = '/auth/login') =>
  ({ switchToHttp: () => ({ getRequest: () => ({ ip, path }) }) }) as unknown as ExecutionContext

describe('RateLimitGuard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('lets requests through until the limit is reached', () => {
    const guard = new RateLimitGuard()
    for (let i = 0; i < RATE_LIMIT_MAX_HITS; i++) {
      expect(guard.canActivate(contextFor('1.1.1.1'))).toBe(true)
    }

    expect(() => guard.canActivate(contextFor('1.1.1.1'))).toThrowError(HttpException)
  })

  it('counts each address and path separately', () => {
    const guard = new RateLimitGuard()
    for (let i = 0; i < RATE_LIMIT_MAX_HITS; i++) guard.canActivate(contextFor('1.1.1.1'))

    expect(guard.canActivate(contextFor('2.2.2.2'))).toBe(true)
    expect(guard.canActivate(contextFor('1.1.1.1', '/auth/register'))).toBe(true)
  })

  it('allows requests again after the window has passed', () => {
    const guard = new RateLimitGuard()
    for (let i = 0; i < RATE_LIMIT_MAX_HITS; i++) guard.canActivate(contextFor('1.1.1.1'))
    vi.advanceTimersByTime(RATE_LIMIT_WINDOW_MS + 1)

    expect(guard.canActivate(contextFor('1.1.1.1'))).toBe(true)
  })
})
