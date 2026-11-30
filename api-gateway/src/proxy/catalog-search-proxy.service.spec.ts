import type { Request } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CatalogSearchProxyService } from './catalog-search-proxy.service.js';

describe('CatalogSearchProxyService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    [
      'catalog',
      '/products/abc?active=true',
      'http://catalog.internal:3006/products/abc?active=true',
    ],
    [
      'search',
      '/search?q=notebook',
      'http://search.internal:3007/search?q=notebook',
    ],
  ])('forwards the %s request to its service', async (service, path, target) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('ok'));
    vi.stubGlobal('fetch', fetchMock);

    const proxy = new CatalogSearchProxyService({
      catalogServiceUrl: new URL('http://catalog.internal:3006'),
      searchServiceUrl: new URL('http://search.internal:3007'),
    });
    const request = {
      originalUrl: path,
      method: 'GET',
      headers: { authorization: 'Bearer access-token' },
    } as Request;

    if (service === 'catalog') {
      await proxy.forwardCatalog(request);
    } else {
      await proxy.forwardSearch(request);
    }

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe(target);
    expect(new Headers(options.headers).get('authorization')).toBe(
      'Bearer access-token',
    );
  });

  it('returns a gateway error when a connected service cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const proxy = new CatalogSearchProxyService({
      catalogServiceUrl: new URL('http://catalog.internal:3006'),
      searchServiceUrl: new URL('http://search.internal:3007'),
    });

    await expect(
      proxy.forwardSearch({
        originalUrl: '/search?q=notebook',
        method: 'GET',
        headers: {},
      } as Request),
    ).rejects.toMatchObject({
      status: 502,
      message: 'Search service is unavailable',
    });
  });
});
