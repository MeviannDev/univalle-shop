import { All, Controller, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { CatalogSearchProxyService } from './catalog-search-proxy.service.js';

@Controller()
export class CatalogSearchProxyController {
  constructor(private readonly proxyService: CatalogSearchProxyService) {}

  @All(['products', 'products/{*path}'])
  async proxyCatalog(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    await this.send(response, () =>
      this.proxyService.forwardCatalog(request),
    );
  }

  @All(['tags', 'tags/{*path}'])
  async proxyTags(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    await this.send(response, () =>
      this.proxyService.forwardCatalog(request),
    );
  }

  @All(['search', 'search/{*path}'])
  async proxySearch(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    await this.send(response, () =>
      this.proxyService.forwardSearch(request),
    );
  }

  private async send(
    response: Response,
    forward: () => Promise<globalThis.Response>,
  ): Promise<void> {
    const upstream = await forward();
    response.status(upstream.status);

    upstream.headers.forEach((value, name) => {
      if (
        !['content-encoding', 'content-length', 'transfer-encoding'].includes(
          name,
        )
      ) {
        response.setHeader(name, value);
      }
    });

    if (!upstream.body) {
      response.end();
      return;
    }

    response.end(Buffer.from(await upstream.arrayBuffer()));
  }
}
