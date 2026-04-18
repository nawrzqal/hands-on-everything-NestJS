import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Role } from '@prisma/client';

export interface JwtAuthenticatedUser {
  userId: string;
  email: string;
  role: Role;
  sessionVersion: number;
}

type JwtAuthenticatedUserProperty = keyof JwtAuthenticatedUser;

export const GetCurrentUser = createParamDecorator(
  (
    data: JwtAuthenticatedUserProperty | undefined,
    context: ExecutionContext,
  ): JwtAuthenticatedUser | JwtAuthenticatedUser[keyof JwtAuthenticatedUser] | undefined => {
    const request = context.switchToHttp().getRequest<{ user?: JwtAuthenticatedUser }>();
    const user = request.user;

    if (user === undefined || data === undefined) {
      return user;
    }

    return user[data];
  },
);

export const CurrentUser = GetCurrentUser;
