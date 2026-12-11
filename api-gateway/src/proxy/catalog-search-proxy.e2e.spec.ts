import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../app.module.js';
import './register-catalog-search-proxies.js';

describe('catalog and search gateway routes', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('forwards catalog, tags and search requests and retains the users route', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(() => Promise.resolve(new Response('forwarded')));
    vi.stubGlobal('fetch', fetchMock);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    try {
      await request(app.getHttpServer())
        .get('/products/item-1?active=true')
        .expect(200, 'forwarded');
      await request(app.getHttpServer())
        .get('/tags')
        .expect(200, 'forwarded');
      await request(app.getHttpServer())
        .get('/search?q=notebook')
        .expect(200, 'forwarded');
      await request(app.getHttpServer())
        .get('/users/me')
        .expect(200, 'forwarded');

      const urls = fetchMock.mock.calls.map(([url]) => String(url));
      expect(urls).toEqual([
        'http://localhost:3006/products/item-1?active=true',
        'http://localhost:3006/tags',
        'http://localhost:3007/search?q=notebook',
        'http://localhost:3002/users/me',
      ]);
    } finally {
      await app.close();
    }
  });
});
