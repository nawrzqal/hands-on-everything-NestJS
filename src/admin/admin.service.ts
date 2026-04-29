import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import {
  AdminUserResponseDto,
  PaginatedAdminUsersResponseDto,
} from './dto/admin-user-response.dto';
import { ListAdminUsersQueryDto } from './dto/list-admin-users-query.dto';

const adminUserSelect = {
  id: true,
  email: true,
  username: true,
  firstName: true,
  lastName: true,
  role: true,
  isVerified: true,
  isBlocked: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

type AdminUserRecord = Prisma.UserGetPayload<{
  select: typeof adminUserSelect;
}>;

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers(
    query: ListAdminUsersQueryDto,
  ): Promise<PaginatedAdminUsersResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.UserWhereInput = {};

    if (query.role !== undefined) {
      where.role = query.role;
    }

    if (query.isVerified !== undefined) {
      where.isVerified = query.isVerified;
    }

    if (query.isBlocked !== undefined) {
      where.isBlocked = query.isBlocked;
    }

    const search = query.search?.trim();

    if (search) {
      const searchTokens = search.split(/\s+/).filter(Boolean);
      const orFilters: Prisma.UserWhereInput[] = [
        {
          email: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          username: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          firstName: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          lastName: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];

      if (searchTokens.length >= 2) {
        const firstToken = searchTokens[0] ?? '';
        const remainingTokens = searchTokens.slice(1).join(' ');

        orFilters.push(
          {
            AND: [
              {
                firstName: {
                  contains: firstToken,
                  mode: 'insensitive',
                },
              },
              {
                lastName: {
                  contains: remainingTokens,
                  mode: 'insensitive',
                },
              },
            ],
          },
          {
            AND: [
              {
                firstName: {
                  contains: remainingTokens,
                  mode: 'insensitive',
                },
              },
              {
                lastName: {
                  contains: firstToken,
                  mode: 'insensitive',
                },
              },
            ],
          },
        );
      }

      where.OR = orFilters;
    }

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: adminUserSelect,
        orderBy: {
          createdAt: 'desc',
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items: users.map((user) => this.toAdminUserResponse(user)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async toggleUserBlock(userId: string): Promise<AdminUserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        isBlocked: true,
      },
    });

    if (user === null) {
      throw new NotFoundException('User not found.');
    }

    const updatedUser = await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        isBlocked: !user.isBlocked,
        refreshToken: null,
        sessionVersion: {
          increment: 1,
        },
      },
      select: adminUserSelect,
    });

    return this.toAdminUserResponse(updatedUser);
  }

  async createAdmin(dto: CreateAdminDto): Promise<AdminUserResponseDto> {
    const email = this.normalizeEmail(dto.email);
    const username = await this.generateUniqueUsername(email);
    const hashedPassword = await argon2.hash(dto.password);

    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          username,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          password: hashedPassword,
          role: Role.ADMIN,
          isVerified: true,
        },
        select: adminUserSelect,
      });

      return this.toAdminUserResponse(user);
    } catch (error: unknown) {
      this.rethrowPrismaConflict(error);
      throw error;
    }
  }

  private toAdminUserResponse(user: AdminUserRecord): AdminUserResponseDto {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isVerified: user.isVerified,
      isBlocked: user.isBlocked,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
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

  private rethrowPrismaConflict(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'A unique constraint was violated while saving the user.',
      );
    }

    if (error instanceof Error) {
      throw new BadRequestException(
        error.message || 'Unable to create admin account.',
      );
    }
  }
}
