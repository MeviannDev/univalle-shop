import { Module } from '@nestjs/common';
import {
  CATALOG_SEARCH_CONFIG,
  loadCatalogSearchConfig,
} from './catalog-search.config.js';
import { CatalogSearchProxyController } from './catalog-search-proxy.controller.js';
import { CatalogSearchProxyService } from './catalog-search-proxy.service.js';

@Module({
  controllers: [CatalogSearchProxyController],
  providers: [
    {
      provide: CATALOG_SEARCH_CONFIG,
      useFactory: loadCatalogSearchConfig,
    },
    CatalogSearchProxyService,
  ],
})
export class CatalogSearchProxyModule {}
