import { NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AdminService } from './admin.service';

type PrismaMock = {
  user: {
    count: jest.Mock;
    create: jest.Mock;
    findMany: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
  };
};

describe('AdminService', () => {
  let adminService: AdminService;
  let prismaMock: PrismaMock;

  beforeEach(() => {
    prismaMock = {
      user: {
        count: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    adminService = new AdminService(prismaMock as unknown as PrismaService);
  });

  it('lists users with filters, search, and pagination metadata', async () => {
    prismaMock.user.count.mockResolvedValue(1);
    prismaMock.user.findMany.mockResolvedValue([
      {
        id: 'user-1',
        email: 'editor@example.com',
        username: 'editor',
        firstName: 'Ava',
        lastName: 'Stone',
        role: Role.USER,
        isVerified: true,
        isBlocked: false,
        createdAt: new Date('2026-04-25T10:00:00.000Z'),
        updatedAt: new Date('2026-04-25T10:10:00.000Z'),
      },
    ]);

    const result = await adminService.listUsers({
      page: 1,
      limit: 20,
      role: Role.USER,
      isVerified: true,
      isBlocked: false,
      search: 'ava stone',
    });

    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });

    const findManyCalls = prismaMock.user.findMany.mock.calls as Array<
      [record: { where: unknown }]
    >;
    const whereArg = findManyCalls[0][0].where as {
      role: Role;
      isVerified: boolean;
      isBlocked: boolean;
      OR: unknown[];
    };

    expect(whereArg.role).toBe(Role.USER);
    expect(whereArg.isVerified).toBe(true);
    expect(whereArg.isBlocked).toBe(false);
    expect(whereArg.OR.length).toBeGreaterThanOrEqual(4);
  });

  it('toggles blocked status and revokes active sessions', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      isBlocked: false,
    });
    prismaMock.user.update.mockResolvedValue({
      id: 'user-1',
      email: 'editor@example.com',
      username: 'editor',
      firstName: 'Ava',
      lastName: 'Stone',
      role: Role.USER,
      isVerified: true,
      isBlocked: true,
      createdAt: new Date('2026-04-25T10:00:00.000Z'),
      updatedAt: new Date('2026-04-25T10:12:00.000Z'),
    });

    const result = await adminService.toggleUserBlock('user-1');

    expect(result.isBlocked).toBe(true);
    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: {
          isBlocked: true,
          refreshToken: null,
          sessionVersion: { increment: 1 },
        },
      }),
    );
  });

  it('throws not found when toggling blocked status for a missing user', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    await expect(
      adminService.toggleUserBlock('missing-user'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('creates a verified admin account with a hashed password', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
      username: 'admin',
      firstName: 'Ava',
      lastName: 'Stone',
      role: Role.ADMIN,
      isVerified: true,
      isBlocked: false,
      createdAt: new Date('2026-04-25T10:00:00.000Z'),
      updatedAt: new Date('2026-04-25T10:00:00.000Z'),
    });

    const result = await adminService.createAdmin({
      email: 'admin@example.com',
      firstName: 'Ava',
      lastName: 'Stone',
      password: 'Str0ng!Passw0rd',
    });

    expect(result.role).toBe(Role.ADMIN);
    expect(result.isVerified).toBe(true);
    const createCalls = prismaMock.user.create.mock.calls as Array<
      [
        record: {
          data: {
            email: string;
            role: Role;
            isVerified: boolean;
            password: string;
          };
        },
      ]
    >;
    expect(createCalls[0][0].data.email).toBe('admin@example.com');
    expect(createCalls[0][0].data.role).toBe(Role.ADMIN);
    expect(createCalls[0][0].data.isVerified).toBe(true);
    expect(createCalls[0][0].data.password).toEqual(expect.any(String));
  });
});
