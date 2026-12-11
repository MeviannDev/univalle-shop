import { Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { ProxyTransportService } from './proxy-transport.service.js';

@Injectable()
export class CatalogSearchProxyService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly proxy: ProxyTransportService,
  ) {}

  forwardCatalog(request: Request): Promise<globalThis.Response> {
    return this.proxy.forward(
      request,
      this.config.catalogServiceUrl,
      'Catalog',
    );
  }

  forwardSearch(request: Request): Promise<globalThis.Response> {
    return this.proxy.forward(request, this.config.searchServiceUrl, 'Search');
  }
}
