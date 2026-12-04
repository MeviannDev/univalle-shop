import {
  BadGatewayException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

interface CurrentUserProfile {
  role: 'CUSTOMER' | 'ADMIN';
  status: 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED';
}

@Injectable()
export class AdminJwtGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authorization = request.header('authorization');
    if (!authorization?.startsWith('Bearer ') || !authorization.slice(7)) {
      throw new UnauthorizedException('Bearer token is required.');
    }

    let usersProfileResponse: Response;
    try {
      usersProfileResponse = await fetch(this.getProfileUrl(), {
        headers: { authorization },
        signal: AbortSignal.timeout(3000),
        redirect: 'manual',
      });
    } catch (error) {
      throw new ServiceUnavailableException(
        'Users service is unavailable for authorization.',
        { cause: error },
      );
    }

    if (
      usersProfileResponse.status === 401 ||
      usersProfileResponse.status === 404
    ) {
      throw new UnauthorizedException('Invalid or expired access token.');
    }
    if (!usersProfileResponse.ok) {
      throw new ServiceUnavailableException(
        `Users service could not validate the current account (HTTP ${usersProfileResponse.status}).`,
      );
    }

    let profile: unknown;
    try {
      profile = await usersProfileResponse.json();
    } catch (error) {
      throw new BadGatewayException(
        'Users service returned an invalid profile response.',
        { cause: error },
      );
    }

    if (!isCurrentUserProfile(profile)) {
      throw new BadGatewayException(
        'Users service returned an invalid profile response.',
      );
    }
    if (profile.role !== 'ADMIN' || profile.status !== 'ACTIVE') {
      throw new ForbiddenException(
        'An active administrator account is required.',
      );
    }
    return true;
  }

  private getProfileUrl(): URL {
    const baseUrl = process.env.USERS_SERVICE_URL ?? 'http://localhost:3002';
    try {
      return new URL('users/me', `${baseUrl.replace(/\/+$/, '')}/`);
    } catch (error) {
      throw new ServiceUnavailableException(
        'USERS_SERVICE_URL is not a valid URL.',
        { cause: error },
      );
    }
  }
}

function isCurrentUserProfile(value: unknown): value is CurrentUserProfile {
  if (typeof value !== 'object' || value === null) return false;
  const profile = value as Record<string, unknown>;
  return (
    (profile.role === 'CUSTOMER' || profile.role === 'ADMIN') &&
    (profile.status === 'PENDING_VERIFICATION' ||
      profile.status === 'ACTIVE' ||
      profile.status === 'SUSPENDED')
  );
}
