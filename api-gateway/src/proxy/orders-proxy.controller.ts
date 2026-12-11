import {
  All,
  Controller,
  Inject,
  NotFoundException,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { ProxyTransportService } from './proxy-transport.service.js';

@Controller()
export class OrdersProxyController {
  constructor(
    private readonly proxy: ProxyTransportService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @All([
    'cart',
    'cart/{*path}',
    'orders',
    'orders/{*path}',
    'admin/orders',
    'admin/orders/{*path}',
  ])
  async proxyOrders(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    if (
      /^\/orders\/[^/?]+\/payment-result(?:[/?]|$)/.test(request.originalUrl)
    ) {
      throw new NotFoundException('Route not found');
    }

    const upstream = await this.proxy.forward(
      request,
      this.config.ordersServiceUrl,
      'Orders',
      true,
    );
    await this.proxy.send(response, upstream);
  }
}
