import {
  BadGatewayException,
  ExecutionContext,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminJwtGuard } from './admin-jwt.guard.js';

describe('AdminJwtGuard', () => {
  let guard: AdminJwtGuard;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubEnv('USERS_SERVICE_URL', 'http://users.example/');
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    guard = new AdminJwtGuard();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('allows only the active administrator profile returned by Users', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ role: 'ADMIN', status: 'ACTIVE' }),
    );

    await expect(
      guard.canActivate(createContext('Bearer valid-access-token')),
    ).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      new URL('http://users.example/users/me'),
      expect.objectContaining({
        headers: { authorization: 'Bearer valid-access-token' },
      }),
    );
  });

  it('rejects a customer according to the current Users profile', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ role: 'CUSTOMER', status: 'ACTIVE' }),
    );

    await expect(
      guard.canActivate(createContext('Bearer valid-access-token')),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects an administrator whose account is not active', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ role: 'ADMIN', status: 'SUSPENDED' }),
    );

    await expect(
      guard.canActivate(createContext('Bearer valid-access-token')),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects missing bearer tokens without calling Users', async () => {
    await expect(guard.canActivate(createContext(undefined))).rejects.toThrow(
      UnauthorizedException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([401, 404])(
    'rejects tokens Users cannot authenticate (HTTP %s)',
    async (status) => {
      fetchMock.mockResolvedValue(new Response(null, { status }));

      await expect(
        guard.canActivate(createContext('Bearer invalid-token')),
      ).rejects.toThrow(UnauthorizedException);
    },
  );

  it('fails closed when Users is unavailable', async () => {
    fetchMock.mockRejectedValue(new Error('connection refused'));

    await expect(
      guard.canActivate(createContext('Bearer valid-access-token')),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('rejects an invalid profile response from Users', async () => {
    fetchMock.mockResolvedValue(Response.json({ role: 'OWNER', status: 'ACTIVE' }));

    await expect(
      guard.canActivate(createContext('Bearer valid-access-token')),
    ).rejects.toThrow(BadGatewayException);
  });
});

function createContext(authorization: string | undefined): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        header: (name: string) =>
          name === 'authorization' ? authorization : undefined,
      }),
    }),
  } as ExecutionContext;
}
