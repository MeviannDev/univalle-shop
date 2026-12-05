import {
  All,
  BadGatewayException,
  Controller,
  ForbiddenException,
  Inject,
  NotFoundException,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { UsersProxyService } from './users-proxy.service.js';

@Controller()
export class UsersProxyController {
  constructor(
    private readonly usersProxy: UsersProxyService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @All(['auth', 'auth/{*path}', 'users', 'users/{*path}'])
  async proxyUsers(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    await this.forward(
      request,
      response,
      this.config.usersServiceUrl,
      'Users',
    );
  }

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
    if (/^\/orders\/[^/?]+\/payment-result(?:[/?]|$)/.test(request.originalUrl)) {
      throw new NotFoundException('Route not found');
    }
    await this.forward(
      request,
      response,
      this.config.ordersServiceUrl,
      'Orders',
    );
  }

  @All(['recommendations', 'recommendations/{*path}'])
  async proxyRecommendations(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const identityResponse = await this.usersProxy.forward(
      {
        originalUrl: '/users/me',
        method: 'GET',
        headers: request.headers,
      } as Request,
      this.config.usersServiceUrl,
      'Users',
    );
    if (!identityResponse.ok) {
      await this.send(response, identityResponse);
      return;
    }

    let identity: unknown;
    try {
      identity = await identityResponse.json();
    } catch (error) {
      throw new BadGatewayException('Users service returned an invalid profile', {
        cause: error,
      });
    }
    if (
      typeof identity !== 'object' ||
      identity === null ||
      !('id' in identity) ||
      typeof identity.id !== 'string'
    ) {
      throw new BadGatewayException('Users service returned an invalid profile');
    }

    const requestedUserId = this.getRequestedUserId(request);
    if (requestedUserId !== identity.id) {
      throw new ForbiddenException('Recommendations are only available for the authenticated user');
    }

    await this.forward(
      request,
      response,
      this.config.recommendationsServiceUrl,
      'Recommendations',
    );
  }

  private async forward(
    request: Request,
    response: Response,
    serviceUrl: URL,
    serviceName: string,
  ): Promise<void> {
    const upstream = await this.usersProxy.forward(
      request,
      serviceUrl,
      serviceName,
    );
    await this.send(response, upstream);
  }

  private async send(
    response: Response,
    upstream: globalThis.Response,
  ): Promise<void> {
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

  private getRequestedUserId(request: Request): string {
    const recommendationPath = /^\/recommendations\/([^/?]+)$/.exec(
      request.path,
    );
    if (request.method === 'GET' && recommendationPath?.[1]) {
      return recommendationPath[1];
    }

    if (
      request.method === 'POST' &&
      ['/recommendations/generate', '/recommendations/events'].includes(
        request.path,
      ) &&
      typeof request.body === 'object' &&
      request.body !== null &&
      'userId' in request.body &&
      typeof request.body.userId === 'string'
    ) {
      return request.body.userId;
    }

    throw new NotFoundException('Route not found');
  }
}
