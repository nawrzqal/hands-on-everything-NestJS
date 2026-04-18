import type { Role } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  userId: string;
  email: string;
  role: Role;
  sessionVersion: number;
  type: 'access' | 'refresh';
}
