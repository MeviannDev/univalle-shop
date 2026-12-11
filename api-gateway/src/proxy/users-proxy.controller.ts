import { All, Controller, Inject, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { ProxyTransportService } from './proxy-transport.service.js';

@Controller()
export class UsersProxyController {
  constructor(
    private readonly proxy: ProxyTransportService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @All(['auth', 'auth/{*path}', 'users', 'users/{*path}'])
  async proxyUsers(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const upstream = await this.proxy.forward(
      request,
      this.config.usersServiceUrl,
      'Users',
      true,
    );
    await this.proxy.send(response, upstream);
  }
}
