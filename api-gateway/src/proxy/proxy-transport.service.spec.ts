import type { Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProxyTransportService } from './proxy-transport.service.js';

describe('ProxyTransportService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('forwards the original URL, method, allowed headers, and body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('ok'));
    vi.stubGlobal('fetch', fetchMock);
    const proxy = new ProxyTransportService();

    await proxy.forward(
      {
        originalUrl: '/orders/order-1?expand=items',
        method: 'POST',
        headers: {
          authorization: 'Bearer access-token',
          'content-type': 'application/json',
          'idempotency-key': 'checkout-key',
          'x-untrusted': 'not-forwarded',
        },
        body: { itemId: 'item-1' },
      } as Request,
      new URL('http://orders.internal:3001/api'),
      'Orders',
      true,
    );

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe(
      'http://orders.internal:3001/api/orders/order-1?expand=items',
    );
    expect(options.method).toBe('POST');
    expect(new Headers(options.headers).get('authorization')).toBe(
      'Bearer access-token',
    );
    expect(new Headers(options.headers).get('idempotency-key')).toBe(
      'checkout-key',
    );
    expect(new Headers(options.headers).has('x-untrusted')).toBe(false);
    expect(options.body).toBe(JSON.stringify({ itemId: 'item-1' }));
  });

  it('does not forward the idempotency key unless requested', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('ok'));
    vi.stubGlobal('fetch', fetchMock);
    const proxy = new ProxyTransportService();

    await proxy.forward(
      {
        originalUrl: '/search?q=notebook',
        method: 'GET',
        headers: { 'idempotency-key': 'checkout-key' },
      } as Request,
      new URL('http://search.internal:3007'),
      'Search',
    );

    const options = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(options.headers).has('idempotency-key')).toBe(false);
    expect(options.body).toBeUndefined();
  });

  it('returns a gateway error when an upstream cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const proxy = new ProxyTransportService();

    await expect(
      proxy.forward(
        {
          originalUrl: '/products/item-1',
          method: 'GET',
          headers: {},
        } as Request,
        new URL('http://catalog.internal:3006'),
        'Catalog',
      ),
    ).rejects.toMatchObject({
      status: 502,
      message: 'Catalog service is unavailable',
    });
  });

  it('copies the upstream status and headers to the client response', async () => {
    const proxy = new ProxyTransportService();
    const response = {
      status: vi.fn().mockReturnThis(),
      setHeader: vi.fn(),
      end: vi.fn(),
    } as unknown as Response;

    await proxy.send(
      response,
      new Response('forwarded', {
        status: 201,
        headers: {
          'content-type': 'text/plain',
          'content-length': '9',
        },
      }),
    );

    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.setHeader).toHaveBeenCalledWith(
      'content-type',
      'text/plain',
    );
    expect(response.setHeader).not.toHaveBeenCalledWith(
      'content-length',
      expect.anything(),
    );
    expect(response.end).toHaveBeenCalledWith(Buffer.from('forwarded'));
  });
});
