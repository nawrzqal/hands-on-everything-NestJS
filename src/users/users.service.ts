import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import type { CompleteUserProfileDto } from './dto/complete-user-profile.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { UserProfileResponseDto } from './dto/user-profile-response.dto';

const userProfileSelect = {
  id: true,
  email: true,
  username: true,
  firstName: true,
  lastName: true,
  role: true,
  shortBio: true,
  avatarUrl: true,
  preferredTopics: {
    select: {
      id: true,
      name: true,
    },
    orderBy: {
      name: 'asc',
    },
  },
} satisfies Prisma.UserSelect;

type UserProfileRecord = Prisma.UserGetPayload<{
  select: typeof userProfileSelect;
}>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async completeProfile(
    userId: string,
    dto: CompleteUserProfileDto,
  ): Promise<UserProfileResponseDto> {
    await this.ensureUserExists(userId);

    const uniqueTopicIds = Array.from(new Set(dto.topicIds));

    const matchedTopics = uniqueTopicIds.length
      ? await this.prisma.topic.findMany({
          where: {
            id: {
              in: uniqueTopicIds,
            },
          },
          select: {
            id: true,
          },
        })
      : [];

    if (matchedTopics.length !== uniqueTopicIds.length) {
      throw new NotFoundException('One or more provided topics do not exist.');
    }

    const updatedUser = await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        shortBio: dto.bio,
        avatarUrl: dto.avatarUrl ?? null,
        preferredTopics: {
          set: uniqueTopicIds.map((topicId) => ({ id: topicId })),
        },
      },
      select: userProfileSelect,
    });

    return this.toUserProfileResponse(updatedUser);
  }

  async logout(userId: string): Promise<{ ok: true; message: string }> {
    await this.ensureUserExists(userId);

    await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        refreshToken: null,
      },
    });

    return {
      ok: true,
      message: 'User logged out successfully.',
    };
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<{ ok: true; message: string }> {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        password: true,
      },
    });

    if (user === null) {
      throw new UnauthorizedException('Authentication required.');
    }

    const oldPasswordMatches = await argon2.verify(user.password, dto.oldPassword);
    if (!oldPasswordMatches) {
      throw new BadRequestException('Old password is incorrect.');
    }

    if (dto.oldPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from the current password.');
    }

    const newPasswordHash = await argon2.hash(dto.newPassword);

    await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        password: newPasswordHash,
        refreshToken: null,
        sessionVersion: {
          increment: 1,
        },
      },
    });

    return {
      ok: true,
      message: 'Password changed successfully.',
    };
  }

  private async ensureUserExists(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
      },
    });

    if (user === null) {
      throw new UnauthorizedException('Authentication required.');
    }
  }

  private toUserProfileResponse(user: UserProfileRecord): UserProfileResponseDto {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      shortBio: user.shortBio,
      avatarUrl: user.avatarUrl,
      preferredTopics: user.preferredTopics,
    };
  }
}
