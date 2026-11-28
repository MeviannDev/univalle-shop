import { describe, expect, it } from 'vitest';
import { AppModule } from '../app.module.js';
import { UsersProxyModule } from './users-proxy.module.js';
import { CatalogSearchProxyModule } from './catalog-search-proxy.module.js';
import './register-catalog-search-proxies.js';

describe('register-catalog-search-proxies', () => {
  it('adds catalog and search modules without removing existing imports', () => {
    const imports = Reflect.getMetadata('imports', AppModule) as unknown[];

    expect(imports).toContain(UsersProxyModule);
    expect(imports).toContain(CatalogSearchProxyModule);
  });
});
