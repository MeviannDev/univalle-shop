import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { UsersProxyController } from './users-proxy.controller.js';
import { UsersProxyService } from './users-proxy.service.js';

function createController(forward: ReturnType<typeof vi.fn>) {
  const config = {
    port: 3000,
    usersServiceUrl: new URL('http://users.internal:3002'),
    ordersServiceUrl: new URL('http://orders.internal:3001/api'),
    recommendationsServiceUrl: new URL(
      'http://recommendations.internal:3004',
    ),
  };
  const controller = new UsersProxyController(
    { forward } as unknown as UsersProxyService,
    config,
  );
  const response = {
    status: vi.fn().mockReturnThis(),
    setHeader: vi.fn(),
    end: vi.fn(),
  } as unknown as Response;
  return { controller, config, response };
}

describe('UsersProxyController recommendations proxy', () => {
  it('only proxies recommendations for the authenticated user', async () => {
    const forward = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'user-1' })))
      .mockResolvedValueOnce(new Response('[]'));
    const { controller, config, response } = createController(forward);
    const request = {
      originalUrl: '/recommendations/user-2',
      path: '/recommendations/user-2',
      method: 'GET',
      headers: { authorization: 'Bearer valid-token' },
    } as Request;

    await expect(
      controller.proxyRecommendations(request, response),
    ).rejects.toMatchObject({ status: 403 });
    expect(forward).toHaveBeenCalledOnce();
    expect(forward).toHaveBeenCalledWith(
      expect.objectContaining({ originalUrl: '/users/me', method: 'GET' }),
      config.usersServiceUrl,
      'Users',
    );
  });

  it('forwards recommendations after validating the caller identity', async () => {
    const forward = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'user-1' })))
      .mockResolvedValueOnce(new Response('[]'));
    const { controller, config, response } = createController(forward);
    const request = {
      originalUrl: '/recommendations/generate',
      path: '/recommendations/generate',
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { userId: 'user-1' },
    } as Request;

    await controller.proxyRecommendations(request, response);

    expect(forward).toHaveBeenCalledTimes(2);
    expect(forward).toHaveBeenNthCalledWith(
      2,
      request,
      config.recommendationsServiceUrl,
      'Recommendations',
    );
    expect(response.status).toHaveBeenCalledWith(200);
  });
});
