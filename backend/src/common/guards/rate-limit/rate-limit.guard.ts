import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common'
import type { Request } from 'express'

export const RATE_LIMIT_WINDOW_MS = 60_000
export const RATE_LIMIT_MAX_HITS = 10
const SWEEP_THRESHOLD = 1000

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, number[]>()

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>()
    const key = `${request.ip ?? 'unknown'}:${request.path}`
    const now = Date.now()
    const recent = (this.hits.get(key) ?? []).filter((time) => now - time < RATE_LIMIT_WINDOW_MS)

    if (recent.length >= RATE_LIMIT_MAX_HITS) {
      throw new HttpException('Too many requests, please try again later', HttpStatus.TOO_MANY_REQUESTS)
    }

    recent.push(now)
    this.hits.set(key, recent)
    this.sweep(now)
    return true
  }

  private sweep(now: number) {
    if (this.hits.size < SWEEP_THRESHOLD) return
    for (const [key, times] of this.hits) {
      if (times.every((time) => now - time >= RATE_LIMIT_WINDOW_MS)) this.hits.delete(key)
    }
  }
}
