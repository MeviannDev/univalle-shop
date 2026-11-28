import 'reflect-metadata';
import { AppModule } from '../app.module.js';
import { CatalogSearchProxyModule } from './catalog-search-proxy.module.js';

const imports = Reflect.getMetadata('imports', AppModule);
if (!Array.isArray(imports)) {
  throw new Error('API Gateway module imports metadata is unavailable');
}

Reflect.defineMetadata('imports', [...imports, CatalogSearchProxyModule], AppModule);
