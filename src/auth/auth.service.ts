import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OtpCode, OtpPurpose, Prisma, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomInt } from 'crypto';
import type { StringValue } from 'ms';
import type { JwtAuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AuthTokensResponseDto,
  AuthenticatedUserResponseDto,
  OtpRequestResponseDto,
  PasswordResetVerificationResponseDto,
  SignupResponseDto,
} from './dto/auth-response.dto';
import type { ForgotPasswordRequestOtpDto } from './dto/forgot-password-request-otp.dto';
import type { ForgotPasswordResetDto } from './dto/forgot-password-reset.dto';
import type { ForgotPasswordVerifyOtpDto } from './dto/forgot-password-verify-otp.dto';
import type { SigninDto } from './dto/signin.dto';
import type { SignupDto } from './dto/signup.dto';
import type { ResendOtpDto } from './dto/resend-otp.dto';
import type { VerifyOtpDto } from './dto/verify-otp.dto';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

const authUserSelect = {
  id: true,
  email: true,
  username: true,
  firstName: true,
  lastName: true,
  role: true,
  isVerified: true,
  isBlocked: true,
  avatarUrl: true,
  shortBio: true,
} satisfies Prisma.UserSelect;

type AuthUser = Prisma.UserGetPayload<{
  select: typeof authUserSelect;
}>;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async signup(dto: SignupDto): Promise<SignupResponseDto> {
    const email = this.normalizeEmail(dto.email);
    const existingUser = await this.prisma.user.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
      },
    });

    if (existingUser !== null) {
      throw new ConflictException('An account with this email already exists.');
    }

    const username = await this.generateUniqueUsername(email);
    const passwordHash = await argon2.hash(dto.password);
    const otp = this.generateOtp();
    const otpHash = await argon2.hash(otp);
    const otpExpiresAt = this.computeOtpExpirationDate();

    try {
      await this.prisma.$transaction(async (transaction) => {
        await transaction.user.create({
          data: {
            email,
            username,
            firstName: dto.firstName.trim(),
            lastName: dto.lastName.trim(),
            password: passwordHash,
          },
        });

        await transaction.otpCode.deleteMany({
          where: {
            email,
            purpose: OtpPurpose.REGISTRATION,
            consumedAt: null,
          },
        });

        await transaction.otpCode.create({
          data: {
            email,
            codeHash: otpHash,
            purpose: OtpPurpose.REGISTRATION,
            expiresAt: otpExpiresAt,
          },
        });
      });
    } catch (error: unknown) {
      this.rethrowPrismaConflict(error, 'Unable to create the user account.');
      throw error;
    }

    this.logger.log(`Registration OTP for ${email}: ${otp}`);

    return {
      ok: true,
      message: 'Signup successful. Verify the OTP to activate the account.',
      email,
      otpExpiresAt,
    };
  }

  async resendRegistrationOtp(
    dto: ResendOtpDto,
  ): Promise<OtpRequestResponseDto> {
    const email = this.normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { isVerified: true },
    });

    if (user === null) {
      throw new NotFoundException('No account found with this email.');
    }

    if (user.isVerified) {
      throw new BadRequestException('This account is already verified.');
    }

    const otp = this.generateOtp();
    const otpHash = await argon2.hash(otp);
    const otpExpiresAt = this.computeOtpExpirationDate();

    await this.prisma.$transaction([
      this.prisma.otpCode.deleteMany({
        where: {
          email,
          purpose: OtpPurpose.REGISTRATION,
          consumedAt: null,
        },
      }),
      this.prisma.otpCode.create({
        data: {
          email,
          codeHash: otpHash,
          purpose: OtpPurpose.REGISTRATION,
          expiresAt: otpExpiresAt,
        },
      }),
    ]);

    this.logger.log(`New registration OTP for ${email}: ${otp}`);

    return {
      ok: true,
      message: 'A new registration OTP has been generated.',
      otpExpiresAt,
    };
  }

  async verifyRegistrationOtp(
    dto: VerifyOtpDto,
  ): Promise<AuthTokensResponseDto> {
    const email = this.normalizeEmail(dto.email);
    const user = await this.getUserByEmail(email);
    const otpRecord = await this.getLatestOtpRecord(
      email,
      OtpPurpose.REGISTRATION,
    );

    await this.verifyOtpRecord(otpRecord, dto.otp);

    const tokenPair = await this.issueTokenPair({
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionVersion: user.sessionVersion,
    });

    await this.prisma.$transaction([
      this.prisma.otpCode.update({
        where: {
          id: otpRecord.id,
        },
        data: {
          isVerified: true,
          consumedAt: new Date(),
        },
      }),
      this.prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          isVerified: true,
          refreshToken: this.hashOpaqueToken(tokenPair.refreshToken),
        },
      }),
    ]);

    return {
      ...tokenPair,
      user: this.toAuthenticatedUserResponse(user),
    };
  }

  async signin(dto: SigninDto): Promise<AuthTokensResponseDto> {
    const user = await this.getUserByEmail(this.normalizeEmail(dto.email));
    const passwordMatches = await argon2.verify(user.password, dto.password);

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (user.isBlocked) {
      throw new UnauthorizedException(
        'Your account has been blocked. Please contact support.',
      );
    }

    if (!user.isVerified) {
      throw new UnauthorizedException(
        'Your email is not verified. Please verify your email before logging in.',
      );
    }

    const tokenPair = await this.issueTokenPair({
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionVersion: user.sessionVersion,
    });

    await this.prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        refreshToken: this.hashOpaqueToken(tokenPair.refreshToken),
      },
    });

    return {
      ...tokenPair,
      user: this.toAuthenticatedUserResponse(user),
    };
  }

  async refreshTokens(
    currentUser: JwtAuthenticatedUser,
  ): Promise<AuthTokensResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: {
        id: currentUser.userId,
      },
      select: {
        ...authUserSelect,
        sessionVersion: true,
      },
    });

    if (user === null || user.sessionVersion !== currentUser.sessionVersion) {
      throw new UnauthorizedException('Refresh token is no longer valid.');
    }

    if (user.isBlocked) {
      throw new UnauthorizedException(
        'Your account has been blocked. Please contact support.',
      );
    }

    if (!user.isVerified) {
      throw new UnauthorizedException(
        'Your email is not verified. Please verify your email before logging in.',
      );
    }

    const tokenPair = await this.issueTokenPair({
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionVersion: user.sessionVersion,
    });

    await this.prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        refreshToken: this.hashOpaqueToken(tokenPair.refreshToken),
      },
    });

    return {
      ...tokenPair,
      user: this.toAuthenticatedUserResponse(user),
    };
  }

  async requestPasswordResetOtp(
    dto: ForgotPasswordRequestOtpDto,
  ): Promise<OtpRequestResponseDto> {
    const email = this.normalizeEmail(dto.email);
    await this.getUserByEmail(email);

    const otp = this.generateOtp();
    const otpHash = await argon2.hash(otp);
    const otpExpiresAt = this.computeOtpExpirationDate();

    await this.prisma.$transaction([
      this.prisma.otpCode.deleteMany({
        where: {
          email,
          purpose: OtpPurpose.PASSWORD_RESET,
          consumedAt: null,
        },
      }),
      this.prisma.otpCode.create({
        data: {
          email,
          codeHash: otpHash,
          purpose: OtpPurpose.PASSWORD_RESET,
          expiresAt: otpExpiresAt,
        },
      }),
    ]);

    this.logger.log(`Password reset OTP for ${email}: ${otp}`);

    return {
      ok: true,
      message: 'Password reset OTP generated successfully.',
      otpExpiresAt,
    };
  }

  async verifyPasswordResetOtp(
    dto: ForgotPasswordVerifyOtpDto,
  ): Promise<PasswordResetVerificationResponseDto> {
    const email = this.normalizeEmail(dto.email);
    const user = await this.getUserByEmail(email);
    const otpRecord = await this.getLatestOtpRecord(
      email,
      OtpPurpose.PASSWORD_RESET,
    );

    await this.verifyOtpRecord(otpRecord, dto.otp);

    const resetToken = randomBytes(48).toString('hex');
    const resetTokenHash = this.hashOpaqueToken(resetToken);
    const expiresAt = this.computePasswordResetTokenExpirationDate();

    await this.prisma.$transaction([
      this.prisma.otpCode.update({
        where: {
          id: otpRecord.id,
        },
        data: {
          isVerified: true,
          consumedAt: new Date(),
        },
      }),
      this.prisma.passwordResetToken.updateMany({
        where: {
          userId: user.id,
          usedAt: null,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      }),
      this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          jtiHash: resetTokenHash,
          expiresAt,
        },
      }),
    ]);

    return {
      ok: true,
      message: 'OTP verified successfully.',
      resetToken,
    };
  }

  async resetPassword(
    dto: ForgotPasswordResetDto,
  ): Promise<{ ok: true; message: string }> {
    const passwordResetToken = await this.prisma.passwordResetToken.findUnique({
      where: {
        jtiHash: this.hashOpaqueToken(dto.resetToken),
      },
      include: {
        user: {
          select: {
            id: true,
          },
        },
      },
    });

    if (passwordResetToken === null) {
      throw new NotFoundException('Password reset token was not found.');
    }

    const now = new Date();
    if (
      passwordResetToken.usedAt !== null ||
      passwordResetToken.revokedAt !== null
    ) {
      throw new BadRequestException(
        'Password reset token has already been used.',
      );
    }

    if (passwordResetToken.expiresAt.getTime() <= now.getTime()) {
      throw new BadRequestException('Password reset token has expired.');
    }

    const newPasswordHash = await argon2.hash(dto.newPassword);

    await this.prisma.$transaction([
      this.prisma.passwordResetToken.update({
        where: {
          id: passwordResetToken.id,
        },
        data: {
          usedAt: now,
        },
      }),
      this.prisma.passwordResetToken.updateMany({
        where: {
          userId: passwordResetToken.userId,
          usedAt: null,
          revokedAt: null,
          id: {
            not: passwordResetToken.id,
          },
        },
        data: {
          revokedAt: now,
        },
      }),
      this.prisma.user.update({
        where: {
          id: passwordResetToken.userId,
        },
        data: {
          password: newPasswordHash,
          refreshToken: null,
          sessionVersion: {
            increment: 1,
          },
        },
      }),
    ]);

    return {
      ok: true,
      message: 'Password has been reset successfully.',
    };
  }

  private async getUserByEmail(email: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        email,
      },
      select: {
        ...authUserSelect,
        password: true,
        sessionVersion: true,
      },
    });

    if (user === null) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  private async getLatestOtpRecord(
    email: string,
    purpose: OtpPurpose,
  ): Promise<OtpCode> {
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: {
        email,
        purpose,
        consumedAt: null,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (otpRecord === null) {
      throw new NotFoundException('OTP was not found.');
    }

    return otpRecord;
  }

  private async verifyOtpRecord(
    otpRecord: OtpCode,
    otp: string,
  ): Promise<void> {
    const now = new Date();

    if (otpRecord.expiresAt.getTime() <= now.getTime()) {
      throw new BadRequestException('OTP has expired.');
    }

    const maxAttempts = this.getOtpMaxAttempts();
    if (otpRecord.attempts >= maxAttempts) {
      throw new BadRequestException(
        'OTP verification attempts exceeded the allowed limit.',
      );
    }

    const matches = await argon2.verify(otpRecord.codeHash, otp);

    if (!matches) {
      const updatedRecord = await this.prisma.otpCode.update({
        where: {
          id: otpRecord.id,
        },
        data: {
          attempts: {
            increment: 1,
          },
        },
      });

      if (updatedRecord.attempts >= maxAttempts) {
        throw new BadRequestException(
          'OTP verification attempts exceeded the allowed limit.',
        );
      }

      throw new BadRequestException('Invalid OTP code.');
    }
  }

  private async issueTokenPair(payloadInput: {
    userId: string;
    email: string;
    role: Role;
    sessionVersion: number;
  }): Promise<Pick<AuthTokensResponseDto, 'accessToken' | 'refreshToken'>> {
    const accessPayload: JwtPayload = {
      sub: payloadInput.userId,
      userId: payloadInput.userId,
      email: payloadInput.email,
      role: payloadInput.role,
      sessionVersion: payloadInput.sessionVersion,
      type: 'access',
    };

    const refreshPayload: JwtPayload = {
      ...accessPayload,
      type: 'refresh',
    };

    const accessToken = await this.jwtService.signAsync(accessPayload, {
      secret: this.configService.getOrThrow<string>('auth.accessSecret', {
        infer: true,
      }),
      expiresIn: this.configService.getOrThrow<string>('auth.accessTtl', {
        infer: true,
      }) as StringValue,
    });

    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: this.configService.getOrThrow<string>('auth.refreshSecret', {
        infer: true,
      }),
      expiresIn: this.configService.getOrThrow<string>('auth.refreshTtl', {
        infer: true,
      }) as StringValue,
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  private toAuthenticatedUserResponse(
    user: AuthUser,
  ): AuthenticatedUserResponseDto {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isVerified: user.isVerified,
      avatarUrl: user.avatarUrl,
      shortBio: user.shortBio,
    };
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private generateOtp(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  private hashOpaqueToken(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private computeOtpExpirationDate(): Date {
    return new Date(Date.now() + this.getOtpTtlMinutes() * 60_000);
  }

  private computePasswordResetTokenExpirationDate(): Date {
    const ttlMinutesCandidate = this.configService.get<unknown>(
      'auth.passwordResetTokenTtlMinutes',
      {
        infer: true,
      },
    );
    const ttlMinutes =
      typeof ttlMinutesCandidate === 'number' ? ttlMinutesCandidate : 15;

    return new Date(Date.now() + ttlMinutes * 60_000);
  }

  private getOtpTtlMinutes(): number {
    const ttlCandidate = this.configService.get<unknown>('auth.otpTtlMinutes', {
      infer: true,
    });

    return typeof ttlCandidate === 'number' ? ttlCandidate : 10;
  }

  private getOtpMaxAttempts(): number {
    const maxAttemptsCandidate = this.configService.get<unknown>(
      'auth.otpMaxAttempts',
      {
        infer: true,
      },
    );

    return typeof maxAttemptsCandidate === 'number' ? maxAttemptsCandidate : 5;
  }

  private async generateUniqueUsername(email: string): Promise<string> {
    const emailLocalPart = email.split('@')[0] ?? 'user';
    const baseUsername = emailLocalPart
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42);
    const safeBaseUsername = baseUsername.length >= 3 ? baseUsername : 'user';

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const suffix = attempt === 0 ? '' : `-${randomBytes(2).toString('hex')}`;
      const candidate = `${safeBaseUsername}${suffix}`.slice(0, 50);
      const existingUser = await this.prisma.user.findUnique({
        where: {
          username: candidate,
        },
        select: {
          id: true,
        },
      });

      if (existingUser === null) {
        return candidate;
      }
    }

    throw new ConflictException(
      'Unable to generate a unique username for this account.',
    );
  }

  private rethrowPrismaConflict(error: unknown, fallbackMessage: string): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'A unique constraint was violated while saving the user.',
      );
    }

    if (error instanceof Error) {
      throw new BadRequestException(error.message || fallbackMessage);
    }
  }
}
