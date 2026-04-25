import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { JwtAuthenticatedUser } from '../decorators/current-user.decorator';

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt-access') {
  handleRequest<TUser = JwtAuthenticatedUser>(
    error: unknown,
    user: TUser | false | undefined,
    _info: unknown,
    context: ExecutionContext,
  ): TUser {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
    }>();
    const hasAuthorizationHeader =
      typeof request.headers.authorization === 'string' &&
      request.headers.authorization.trim().length > 0;

    if (!hasAuthorizationHeader) {
      return undefined as TUser;
    }

    if (error instanceof Error) {
      throw new UnauthorizedException(error.message);
    }

    if (user === false || user === undefined) {
      throw new UnauthorizedException('Invalid access token.');
    }

    return user;
  }
}
