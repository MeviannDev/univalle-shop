import { createHmac } from 'node:crypto';
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminJwtGuard } from './admin-jwt.guard.js';

const SECRET = 'a-test-secret-with-at-least-32-bytes';

describe('AdminJwtGuard', () => {
  let guard: AdminJwtGuard;

  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', SECRET);
    guard = new AdminJwtGuard();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('allows a valid administrator access token', () => {
    expect(guard.canActivate(createContext(createToken('ADMIN')))).toBe(true);
  });

  it('rejects a valid token without the administrator role', () => {
    expect(() =>
      guard.canActivate(createContext(createToken('CUSTOMER'))),
    ).toThrow(ForbiddenException);
  });

  it('rejects missing, invalid, and expired tokens', () => {
    expect(() => guard.canActivate(createContext(undefined))).toThrow(
      UnauthorizedException,
    );
    expect(() => guard.canActivate(createContext('not-a-token'))).toThrow(
      UnauthorizedException,
    );
    expect(
      () => guard.canActivate(createContext(createToken('ADMIN', 0))),
    ).toThrow(UnauthorizedException);
  });
});

function createContext(authorization: string | undefined): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        header: (name: string) =>
          name === 'authorization' && authorization
            ? `Bearer ${authorization}`
            : undefined,
      }),
    }),
  } as ExecutionContext;
}

function createToken(role: 'ADMIN' | 'CUSTOMER', lifetimeSeconds = 3600): string {
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode({
    sub: 'user-id',
    email: 'admin@correounivalle.edu.co',
    role,
    iss: 'users-service',
    exp: Math.floor(Date.now() / 1000) + lifetimeSeconds,
  });
  const input = `${header}.${payload}`;
  const signature = createHmac('sha256', SECRET)
    .update(input)
    .digest('base64url');
  return `${input}.${signature}`;
}

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}
