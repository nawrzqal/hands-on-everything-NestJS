import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ArticleStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ArticlesService } from './articles.service';

type PrismaMock = {
  article: {
    create: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
    findMany: jest.Mock;
    count: jest.Mock;
  };
  topic: {
    findMany: jest.Mock;
  };
};

type ArticleCreateCall = {
  data: {
    title: string;
    status: ArticleStatus;
    content: string | null;
    author: { connect: { id: string } };
    topics: { connect: Array<{ id: string }> };
  };
};

const now = new Date('2026-04-25T10:00:00.000Z');

function makeArticle(overrides: Record<string, unknown> = {}) {
  return {
    id: 'article-1',
    title: 'My first article',
    subtitle: null,
    content: JSON.stringify({
      version: 1,
      blocks: [{ type: 'paragraph', text: 'Writing on Stellora' }],
    }),
    previewImage: null,
    status: ArticleStatus.DRAFT,
    scheduledAt: null,
    authorId: 'author-1',
    author: {
      id: 'author-1',
      username: 'editor',
      firstName: 'Ava',
      lastName: 'Stone',
      avatarUrl: null,
      shortBio: null,
    },
    topics: [{ id: 'topic-1', name: 'Technology' }],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('ArticlesService', () => {
  let articlesService: ArticlesService;
  let prismaMock: PrismaMock;

  beforeEach(() => {
    prismaMock = {
      article: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      topic: {
        findMany: jest.fn(),
      },
    };

    articlesService = new ArticlesService(
      prismaMock as unknown as PrismaService,
    );
  });

  it('creates a draft article and serializes rich content into the text column', async () => {
    prismaMock.topic.findMany.mockResolvedValue([{ id: 'topic-1' }]);
    prismaMock.article.create.mockImplementation(
      (input: { data: { content: string } }) =>
        Promise.resolve(makeArticle({ content: input.data.content })),
    );

    const result = await articlesService.createDraft('author-1', {
      title: ' My first article ',
      topicIds: ['topic-1'],
      content: {
        version: 1,
        blocks: [{ type: 'paragraph', text: 'Writing on Stellora' }],
      },
    });

    expect(result.content?.blocks).toEqual([
      { type: 'paragraph', text: 'Writing on Stellora' },
    ]);
    const createCalls = prismaMock.article.create.mock.calls as [
      ArticleCreateCall,
    ][];
    const createCall = createCalls[0][0];

    expect(createCall.data.title).toBe('My first article');
    expect(createCall.data.status).toBe(ArticleStatus.DRAFT);
    expect(createCall.data.author).toEqual({ connect: { id: 'author-1' } });
    expect(createCall.data.topics).toEqual({ connect: [{ id: 'topic-1' }] });
    expect(typeof createCall.data.content).toBe('string');
  });

  it('rejects draft creation when one of the provided topics does not exist', async () => {
    prismaMock.topic.findMany.mockResolvedValue([{ id: 'topic-1' }]);

    await expect(
      articlesService.createDraft('author-1', {
        title: 'Draft',
        topicIds: ['topic-1', 'topic-2'],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prismaMock.article.create).not.toHaveBeenCalled();
  });

  it('prevents a non-author from updating an article', async () => {
    prismaMock.article.findUnique.mockResolvedValue(
      makeArticle({ authorId: 'author-2' }),
    );

    await expect(
      articlesService.update('author-1', 'article-1', {
        title: 'Updated title',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(prismaMock.article.update).not.toHaveBeenCalled();
  });

  it('rejects publishing an empty draft', async () => {
    prismaMock.article.findUnique.mockResolvedValue(
      makeArticle({
        title: '   ',
        content: JSON.stringify({ version: 1, blocks: [] }),
      }),
    );

    await expect(
      articlesService.publish('author-1', 'article-1'),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prismaMock.article.update).not.toHaveBeenCalled();
  });

  it('hides another author draft from public reads', async () => {
    prismaMock.article.findUnique.mockResolvedValue(
      makeArticle({ authorId: 'author-2' }),
    );

    await expect(
      articlesService.findReadableById('article-1', 'author-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
