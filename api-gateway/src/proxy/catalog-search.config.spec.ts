import { describe, expect, it } from 'vitest';
import { loadCatalogSearchConfig } from './catalog-search.config.js';

describe('loadCatalogSearchConfig', () => {
  it('uses the catalog and search service defaults', () => {
    expect(loadCatalogSearchConfig({})).toEqual({
      catalogServiceUrl: new URL('http://localhost:3006'),
      searchServiceUrl: new URL('http://localhost:3007'),
    });
  });

  it('loads configured service URLs', () => {
    expect(
      loadCatalogSearchConfig({
        CATALOG_SERVICE_URL: 'https://catalog.example.com/api/',
        SEARCH_SERVICE_URL: 'https://search.example.com',
      }),
    ).toEqual({
      catalogServiceUrl: new URL('https://catalog.example.com/api/'),
      searchServiceUrl: new URL('https://search.example.com'),
    });
  });

  it.each([
    ['CATALOG_SERVICE_URL', 'not a URL'],
    ['CATALOG_SERVICE_URL', 'ftp://catalog.example.com'],
    ['SEARCH_SERVICE_URL', 'http://user:password@search.example.com'],
    ['SEARCH_SERVICE_URL', 'http://search.example.com?debug=true'],
  ])('rejects invalid %s value %s', (name, value) => {
    expect(() =>
      loadCatalogSearchConfig({ [name]: value }),
    ).toThrow(name);
  });
});
