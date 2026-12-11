import { Module } from '@nestjs/common';
import { ConfigModule } from '../config/config.module.js';
import { ProxyTransportModule } from './proxy-transport.module.js';
import { CatalogSearchProxyController } from './catalog-search-proxy.controller.js';
import { CatalogSearchProxyService } from './catalog-search-proxy.service.js';

@Module({
  imports: [ConfigModule, ProxyTransportModule],
  controllers: [CatalogSearchProxyController],
  providers: [CatalogSearchProxyService],
})
export class CatalogSearchProxyModule {}
