import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthSecurityModule } from './auth-security.module.js';

describe('AuthSecurityModule JWT secret configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    '',
    'development-only-secret-change-before-deploy-32',
    'local-only-change-this-secret-before-deploy-32',
  ])('rejects missing or publicly known secrets', async (secret) => {
    vi.stubEnv('JWT_SECRET', secret);

    await expect(
      Test.createTestingModule({ imports: [AuthSecurityModule] }).compile(),
    ).rejects.toThrow('JWT_SECRET');
  });

  it('accepts a configured private secret of at least 32 bytes', async () => {
    vi.stubEnv('JWT_SECRET', 'a-private-random-secret-with-at-least-32-bytes');

    const moduleRef = await Test.createTestingModule({
      imports: [AuthSecurityModule],
    }).compile();

    await moduleRef.close();
  });
});
