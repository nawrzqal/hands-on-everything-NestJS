import { UnauthorizedException } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

type PrismaMock = {
  topic: {
    findMany: jest.Mock;
  };
  user: {
    update: jest.Mock;
    findUnique: jest.Mock;
  };
};

type CompleteProfileUpdateCall = {
  where: {
    id: string;
  };
  data: {
    shortBio: string;
    avatarUrl: string | null;
    preferredTopics: {
      set: Array<{ id: string }>;
    };
  };
};

type ChangePasswordUpdateCall = {
  where: {
    id: string;
  };
  data: {
    password: string;
    refreshToken: null;
    sessionVersion: {
      increment: number;
    };
  };
};

describe('UsersService', () => {
  let usersService: UsersService;
  let prismaMock: PrismaMock;

  beforeEach(() => {
    prismaMock = {
      topic: {
        findMany: jest.fn(),
      },
      user: {
        update: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    usersService = new UsersService(prismaMock as unknown as PrismaService);
  });

  it('updates the user profile and replaces preferred topics', async () => {
    prismaMock.topic.findMany.mockResolvedValue([
      { id: 'topic-1' },
      { id: 'topic-2' },
    ]);
    prismaMock.user.update.mockResolvedValue({
      id: 'user-1',
      email: 'editor@example.com',
      username: 'editor',
      firstName: 'Ava',
      lastName: 'Stone',
      role: Role.USER,
      shortBio: 'Design systems writer.',
      avatarUrl: 'https://cdn.example.com/avatar.png',
      preferredTopics: [
        { id: 'topic-2', name: 'Design' },
        { id: 'topic-1', name: 'Engineering' },
      ],
    });

    const result = await usersService.completeProfile('user-1', {
      bio: 'Design systems writer.',
      avatarUrl: 'https://cdn.example.com/avatar.png',
      topicIds: ['topic-1', 'topic-2'],
    });

    expect(result.preferredTopics).toHaveLength(2);
    const updateCalls = prismaMock.user.update.mock.calls as Array<
      [record: CompleteProfileUpdateCall]
    >;

    expect(updateCalls[0][0].where).toEqual({ id: 'user-1' });
    expect(updateCalls[0][0].data.shortBio).toBe('Design systems writer.');
    expect(updateCalls[0][0].data.avatarUrl).toBe(
      'https://cdn.example.com/avatar.png',
    );
    expect(updateCalls[0][0].data.preferredTopics.set).toEqual([
      { id: 'topic-1' },
      { id: 'topic-2' },
    ]);
  });

  it('changes the password, increments session version, and clears the refresh token', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      password: await argon2.hash('Str0ng!Passw0rd'),
    });
    prismaMock.user.update.mockResolvedValue({ id: 'user-1' });

    const result = await usersService.changePassword('user-1', {
      oldPassword: 'Str0ng!Passw0rd',
      newPassword: 'An0ther!Str0ngPass',
    });

    expect(result).toEqual({
      ok: true,
      message: 'Password changed successfully.',
    });
    const updateCalls = prismaMock.user.update.mock.calls as Array<
      [record: ChangePasswordUpdateCall]
    >;

    expect(updateCalls[0][0].where).toEqual({ id: 'user-1' });
    expect(updateCalls[0][0].data.refreshToken).toBeNull();
    expect(updateCalls[0][0].data.sessionVersion).toEqual({ increment: 1 });
    expect(updateCalls[0][0].data.password).not.toBe('An0ther!Str0ngPass');
  });

  it('throws when logout is requested for a missing user', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    await expect(usersService.logout('missing-user')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
