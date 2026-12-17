import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import type { AuthUser } from '../types/auth-user.type';

/**
 * Lets requests without an Authorization header through anonymously, while
 * resolving the user when a valid bearer token is sent. A token that is sent
 * but invalid/expired still gets 401, so the app refreshes it instead of
 * silently receiving an anonymous (unpersonalised) response.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = AuthUser>(
    _error: unknown,
    user: TUser,
    _info: unknown,
    context: ExecutionContext,
  ): TUser {
    if (user) {
      return user;
    }

    const request = context.switchToHttp().getRequest<Request>();

    if (request.headers.authorization) {
      throw new UnauthorizedException('Access token is invalid or expired.');
    }

    return undefined as TUser;
  }
}
