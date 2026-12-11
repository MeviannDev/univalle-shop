import { BadGatewayException, Injectable } from '@nestjs/common';
import type { Request, Response } from 'express';

type ProxyRequest = Pick<Request, 'originalUrl' | 'method' | 'headers'> &
  Partial<Pick<Request, 'body'>>;

const REQUEST_HEADERS = [
  'accept',
  'accept-language',
  'authorization',
  'content-type',
  'cookie',
  'user-agent',
  'x-request-id',
];

@Injectable()
export class ProxyTransportService {
  async forward(
    request: ProxyRequest,
    serviceUrl: URL,
    serviceName: string,
    forwardIdempotencyKey = false,
  ): Promise<globalThis.Response> {
    const basePath = serviceUrl.pathname.replace(/\/+$/, '');
    const targetUrl = new URL(
      `${basePath}${request.originalUrl}`,
      serviceUrl.origin,
    );
    const headers = new Headers();

    for (const name of REQUEST_HEADERS) {
      const value = request.headers[name];
      if (typeof value === 'string') headers.set(name, value);
      else if (value) headers.set(name, value.join(', '));
    }

    if (forwardIdempotencyKey) {
      const value = request.headers['idempotency-key'];
      if (typeof value === 'string') headers.set('idempotency-key', value);
      else if (value) headers.set('idempotency-key', value.join(', '));
    }

    const hasBody =
      request.body !== undefined && !['GET', 'HEAD'].includes(request.method);
    const body: BodyInit | undefined = hasBody
      ? Buffer.isBuffer(request.body)
        ? new Uint8Array(request.body)
        : typeof request.body === 'string'
          ? request.body
          : JSON.stringify(request.body)
      : undefined;

    if (hasBody && !headers.has('content-type')) {
      headers.set('content-type', 'application/json');
    }

    try {
      return await fetch(targetUrl, {
        method: request.method,
        headers,
        ...(body === undefined ? {} : { body }),
        redirect: 'manual',
      });
    } catch (error) {
      throw new BadGatewayException(`${serviceName} service is unavailable`, {
        cause: error,
      });
    }
  }

  async send(response: Response, upstream: globalThis.Response): Promise<void> {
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
