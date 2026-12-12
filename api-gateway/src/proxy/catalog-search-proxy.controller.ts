import { All, Controller, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { CatalogSearchProxyService } from './catalog-search-proxy.service.js';
import { ProxyTransportService } from './proxy-transport.service.js';

@Controller()
export class CatalogSearchProxyController {
  constructor(
    private readonly proxyService: CatalogSearchProxyService,
    private readonly proxyTransport: ProxyTransportService,
  ) {}

  @All(['products', 'products/{*path}', 'categories', 'categories/{*path}'])
  async proxyCatalog(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const upstream = await this.proxyService.forwardCatalog(request);
    await this.proxyTransport.send(response, upstream);
  }

  @All(['search', 'search/{*path}'])
  async proxySearch(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const upstream = await this.proxyService.forwardSearch(request);
    await this.proxyTransport.send(response, upstream);
  }
}
