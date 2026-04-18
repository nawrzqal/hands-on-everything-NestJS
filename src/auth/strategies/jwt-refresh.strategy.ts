import { createHash } from 'crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { PrismaService } from '../../prisma/prisma.service';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import type { JwtAuthenticatedUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../interfaces/jwt-payload.interface';

type RequestWithRefreshToken = Request & {
  refreshToken?: string;
};

function extractBearerToken(request: Request): string | null {
  return ExtractJwt.fromAuthHeaderAsBearerToken()(request) ?? null;
}

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      passReqToCallback: true,
      secretOrKey: configService.getOrThrow<string>('auth.refreshSecret', { infer: true }),
    });
  }

  async validate(
    request: RequestWithRefreshToken,
    payload: JwtPayload,
  ): Promise<JwtAuthenticatedUser> {
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    const refreshToken = extractBearerToken(request);

    if (refreshToken === null) {
      throw new UnauthorizedException('Refresh token is required.');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.userId,
      },
      select: {
        id: true,
        email: true,
        role: true,
        sessionVersion: true,
        refreshToken: true,
      },
    });

    const refreshTokenHash = createHash('sha256').update(refreshToken).digest('hex');

    if (
      user === null ||
      user.sessionVersion !== payload.sessionVersion ||
      user.refreshToken === null ||
      user.refreshToken !== refreshTokenHash
    ) {
      throw new UnauthorizedException('Refresh token is no longer valid.');
    }

    request.refreshToken = refreshToken;

    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionVersion: user.sessionVersion,
    };
  }
}
