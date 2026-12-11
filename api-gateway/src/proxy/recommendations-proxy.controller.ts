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
import { ProxyTransportService } from './proxy-transport.service.js';

@Controller()
export class RecommendationsProxyController {
  constructor(
    private readonly proxy: ProxyTransportService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @All(['recommendations', 'recommendations/{*path}'])
  async proxyRecommendations(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const identityResponse = await this.proxy.forward(
      {
        originalUrl: '/users/me',
        method: 'GET',
        headers: request.headers,
      },
      this.config.usersServiceUrl,
      'Users',
      true,
    );
    if (!identityResponse.ok) {
      await this.proxy.send(response, identityResponse);
      return;
    }

    let identity: unknown;
    try {
      identity = await identityResponse.json();
    } catch (error) {
      throw new BadGatewayException(
        'Users service returned an invalid profile',
        { cause: error },
      );
    }
    if (
      typeof identity !== 'object' ||
      identity === null ||
      !('id' in identity) ||
      typeof identity.id !== 'string'
    ) {
      throw new BadGatewayException(
        'Users service returned an invalid profile',
      );
    }

    const requestedUserId = this.getRequestedUserId(request);
    if (requestedUserId !== identity.id) {
      throw new ForbiddenException(
        'Recommendations are only available for the authenticated user',
      );
    }

    const upstream = await this.proxy.forward(
      request,
      this.config.recommendationsServiceUrl,
      'Recommendations',
      true,
    );
    await this.proxy.send(response, upstream);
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
