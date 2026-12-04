import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

interface AccessTokenPayload {
  sub?: unknown;
  email?: unknown;
  role?: unknown;
  iss?: unknown;
  exp?: unknown;
}

const DEVELOPMENT_JWT_SECRET =
  'development-only-secret-change-before-deploy-32';

@Injectable()
export class AdminJwtGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const secret = this.getJwtSecret();
    const request = context.switchToHttp().getRequest<Request>();
    const authorization = request.header('authorization');
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer token is required.');
    }

    const payload = this.verifyToken(authorization.slice(7), secret);
    if (payload.role !== 'ADMIN') {
      throw new ForbiddenException('Administrator role is required.');
    }
    return true;
  }

  private getJwtSecret(): string {
    const secret = process.env.JWT_SECRET ?? DEVELOPMENT_JWT_SECRET;
    if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
      throw new ServiceUnavailableException(
        'Catalog JWT authentication is not configured.',
      );
    }
    if (Buffer.byteLength(secret) < 32) {
      throw new ServiceUnavailableException(
        'JWT_SECRET must contain at least 32 bytes.',
      );
    }
    return secret;
  }

  private verifyToken(token: string, secret: string): AccessTokenPayload {
    const [headerPart, payloadPart, signature, ...rest] = token.split('.');
    if (!headerPart || !payloadPart || !signature || rest.length) {
      throw new UnauthorizedException('Invalid or expired access token.');
    }

    const input = `${headerPart}.${payloadPart}`;
    const expected = createHmac('sha256', secret).update(input).digest();
    const provided = Buffer.from(signature, 'base64url');
    if (
      provided.length !== expected.length ||
      !timingSafeEqual(expected, provided)
    ) {
      throw new UnauthorizedException('Invalid or expired access token.');
    }

    let header: { alg?: unknown };
    let payload: AccessTokenPayload;
    try {
      header = JSON.parse(
        Buffer.from(headerPart, 'base64url').toString('utf8'),
      ) as { alg?: unknown };
      payload = JSON.parse(
        Buffer.from(payloadPart, 'base64url').toString('utf8'),
      ) as AccessTokenPayload;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token.');
    }

    if (
      header.alg !== 'HS256' ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.email !== 'string' ||
      !payload.email ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Math.floor(Date.now() / 1000) ||
      payload.iss !== 'users-service'
    ) {
      throw new UnauthorizedException('Invalid or expired access token.');
    }

    return payload;
  }
}
