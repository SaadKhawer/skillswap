import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const RATE_LIMIT_KEY = 'rate_limit_config';

export interface RateLimitConfig {
  max: number;
  windowSeconds: number;
}

export const RateLimit = (max: number, windowSeconds: number) =>
  SetMetadata(RATE_LIMIT_KEY, { max, windowSeconds } satisfies RateLimitConfig);

/**
 * Lightweight in-memory sliding-window rate limiter per client IP + route.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const config = this.reflector.getAllAndOverride<RateLimitConfig>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!config) return true;

    const req = context.switchToHttp().getRequest();
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    const key = `${ip}:${context.getClass().name}:${context.getHandler().name}`;

    const now = Date.now();
    const windowMs = config.windowSeconds * 1000;
    const recent = (this.hits.get(key) ?? []).filter((ts) => now - ts < windowMs);

    if (recent.length >= config.max) {
      throw new HttpException(
        'Too many requests. Please try again shortly.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }
}

