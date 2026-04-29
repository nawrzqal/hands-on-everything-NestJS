import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OtpPurpose, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

type PrismaMock = {
  user: {
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
  otpCode: {
    deleteMany: jest.Mock;
    create: jest.Mock;
    findFirst: jest.Mock;
    update: jest.Mock;
  };
  passwordResetToken: {
    findUnique: jest.Mock;
    update: jest.Mock;
    updateMany: jest.Mock;
    create: jest.Mock;
  };
  $transaction: jest.Mock;
};

type TransactionCallback = (transaction: PrismaMock) => unknown;

describe('AuthService', () => {
  let authService: AuthService;
  let prismaMock: PrismaMock;
  let jwtServiceMock: { signAsync: jest.Mock };

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      otpCode: {
        deleteMany: jest.fn(),
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      passwordResetToken: {
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn(async (input: unknown) => {
        if (typeof input === 'function') {
          const transactionCallback = input as TransactionCallback;
          return transactionCallback(prismaMock);
        }

        if (Array.isArray(input)) {
          return Promise.all(input);
        }

        return input;
      }),
    };

    jwtServiceMock = {
      signAsync: jest.fn(),
    };

    const configService = new ConfigService({
      auth: {
        accessSecret: 'access-secret',
        accessTtl: '15m',
        refreshSecret: 'refresh-secret',
        refreshTtl: '7d',
        otpTtlMinutes: 10,
        otpMaxAttempts: 5,
        passwordResetTokenTtlMinutes: 15,
      },
    });

    authService = new AuthService(
      prismaMock as unknown as PrismaService,
      jwtServiceMock as unknown as JwtService,
      configService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates a pending user and logs the registration OTP during signup', async () => {
    const loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    prismaMock.user.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    prismaMock.user.create.mockResolvedValue({ id: 'user-1' });
    prismaMock.otpCode.deleteMany.mockResolvedValue({ count: 0 });
    prismaMock.otpCode.create.mockResolvedValue({ id: 'otp-1' });

    const result = await authService.signup({
      email: 'Editor@example.com',
      firstName: 'Ava',
      lastName: 'Stone',
      password: 'Str0ng!Passw0rd',
    });

    expect(result.ok).toBe(true);
    expect(result.email).toBe('editor@example.com');
    const signupCreateCalls = prismaMock.user.create.mock.calls as Array<
      [record: { data: { email: string; firstName: string; lastName: string } }]
    >;
    expect(signupCreateCalls[0][0].data.email).toBe('editor@example.com');
    expect(signupCreateCalls[0][0].data.firstName).toBe('Ava');
    expect(signupCreateCalls[0][0].data.lastName).toBe('Stone');

    const otpCreateCalls = prismaMock.otpCode.create.mock.calls as Array<
      [record: { data: { email: string; purpose: OtpPurpose } }]
    >;
    expect(otpCreateCalls[0][0].data.email).toBe('editor@example.com');
    expect(otpCreateCalls[0][0].data.purpose).toBe(OtpPurpose.REGISTRATION);
    expect(loggerSpy).toHaveBeenCalledWith(
      expect.stringContaining('Registration OTP for editor@example.com:'),
    );
  });

  it('authenticates a user on signin and stores the refresh token hash', async () => {
    const passwordHash = await argon2.hash('Str0ng!Passw0rd');
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'editor@example.com',
      username: 'editor',
      firstName: 'Ava',
      lastName: 'Stone',
      password: passwordHash,
      role: Role.USER,
      isVerified: true,
      isBlocked: false,
      avatarUrl: null,
      shortBio: null,
      sessionVersion: 2,
    });
    jwtServiceMock.signAsync
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');
    prismaMock.user.update.mockResolvedValue({ id: 'user-1' });

    const result = await authService.signin({
      email: 'editor@example.com',
      password: 'Str0ng!Passw0rd',
    });

    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: {
        id: 'user-1',
        email: 'editor@example.com',
        username: 'editor',
        firstName: 'Ava',
        lastName: 'Stone',
        role: Role.USER,
        isVerified: true,
        avatarUrl: null,
        shortBio: null,
      },
    });
    const updateCalls = prismaMock.user.update.mock.calls as Array<
      [record: { data: { refreshToken: string } }]
    >;
    expect(updateCalls[0][0].data.refreshToken).toEqual(expect.any(String));
    expect(updateCalls[0][0].data.refreshToken).not.toBe('refresh-token');
  });

  it('refreshes tokens and stores the rotated refresh token hash', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'editor@example.com',
      username: 'editor',
      firstName: 'Ava',
      lastName: 'Stone',
      role: Role.USER,
      isVerified: true,
      isBlocked: false,
      avatarUrl: null,
      shortBio: null,
      sessionVersion: 3,
    });
    jwtServiceMock.signAsync
      .mockResolvedValueOnce('new-access-token')
      .mockResolvedValueOnce('new-refresh-token');
    prismaMock.user.update.mockResolvedValue({ id: 'user-1' });

    const result = await authService.refreshTokens({
      userId: 'user-1',
      email: 'editor@example.com',
      role: Role.USER,
      sessionVersion: 3,
    });

    expect(result).toEqual({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
      user: {
        id: 'user-1',
        email: 'editor@example.com',
        username: 'editor',
        firstName: 'Ava',
        lastName: 'Stone',
        role: Role.USER,
        isVerified: true,
        avatarUrl: null,
        shortBio: null,
      },
    });

    const refreshUpdateCalls = prismaMock.user.update.mock.calls as Array<
      [record: { data: { refreshToken: string } }]
    >;
    expect(refreshUpdateCalls[0][0].data.refreshToken).toEqual(
      expect.any(String),
    );
    expect(refreshUpdateCalls[0][0].data.refreshToken).not.toBe(
      'new-refresh-token',
    );
  });

  it('rejects refresh when session version no longer matches', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'editor@example.com',
      username: 'editor',
      firstName: 'Ava',
      lastName: 'Stone',
      role: Role.USER,
      isVerified: true,
      isBlocked: false,
      avatarUrl: null,
      shortBio: null,
      sessionVersion: 4,
    });

    await expect(
      authService.refreshTokens({
        userId: 'user-1',
        email: 'editor@example.com',
        role: Role.USER,
        sessionVersion: 3,
      }),
    ).rejects.toThrow('Refresh token is no longer valid.');

    expect(jwtServiceMock.signAsync).not.toHaveBeenCalled();
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('rejects OTP verification after the attempt limit is exceeded', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'editor@example.com',
      username: 'editor',
      firstName: 'Ava',
      lastName: 'Stone',
      password: await argon2.hash('Str0ng!Passw0rd'),
      role: Role.USER,
      isVerified: false,
      isBlocked: false,
      avatarUrl: null,
      shortBio: null,
      sessionVersion: 0,
    });
    prismaMock.otpCode.findFirst.mockResolvedValue({
      id: 'otp-1',
      email: 'editor@example.com',
      codeHash: await argon2.hash('111111'),
      purpose: OtpPurpose.REGISTRATION,
      expiresAt: new Date(Date.now() + 60_000),
      attempts: 4,
      isVerified: false,
      consumedAt: null,
      createdAt: new Date(),
    });
    prismaMock.otpCode.update.mockResolvedValue({ attempts: 5 });

    await expect(
      authService.verifyRegistrationOtp({
        email: 'editor@example.com',
        otp: '000000',
      }),
    ).rejects.toThrow('OTP verification attempts exceeded the allowed limit.');
  });

  it('rejects signin for blocked users', async () => {
    const passwordHash = await argon2.hash('Str0ng!Passw0rd');
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'editor@example.com',
      username: 'editor',
      firstName: 'Ava',
      lastName: 'Stone',
      password: passwordHash,
      role: Role.USER,
      isVerified: true,
      isBlocked: true,
      avatarUrl: null,
      shortBio: null,
      sessionVersion: 2,
    });

    await expect(
      authService.signin({
        email: 'editor@example.com',
        password: 'Str0ng!Passw0rd',
      }),
    ).rejects.toThrow('Your account has been blocked. Please contact support.');

    expect(jwtServiceMock.signAsync).not.toHaveBeenCalled();
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});
