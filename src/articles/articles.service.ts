import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ArticleStatus, Prisma } from '@prisma/client';
import { SuccessMessageResponseDto } from '../common/dto/success-response.dto';
import { PrismaService } from '../prisma/prisma.service';
import {
  articleHasPublishableContent,
  parseArticleContent,
  serializeArticleContent,
} from './article-content.mapper';
import {
  ArticleResponseDto,
  PaginatedArticlesResponseDto,
} from './dto/article-response.dto';
import { CreateArticleDto } from './dto/create-article.dto';
import { ListMyArticlesQueryDto } from './dto/list-my-articles-query.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

const articleSelect = {
  id: true,
  title: true,
  subtitle: true,
  content: true,
  previewImage: true,
  status: true,
  scheduledAt: true,
  authorId: true,
  author: {
    select: {
      id: true,
      username: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
      shortBio: true,
    },
  },
  topics: {
    select: {
      id: true,
      name: true,
    },
    orderBy: {
      name: 'asc',
    },
  },
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ArticleSelect;

type ArticleRecord = Prisma.ArticleGetPayload<{
  select: typeof articleSelect;
}>;

@Injectable()
export class ArticlesService {
  constructor(private readonly prisma: PrismaService) {}

  async createDraft(
    authorId: string,
    dto: CreateArticleDto,
  ): Promise<ArticleResponseDto> {
    const topicIds = this.normalizeTopicIds(dto.topicIds);
    await this.ensureTopicsExist(topicIds);

    const article = await this.prisma.article.create({
      data: {
        title: this.normalizeTitle(dto.title),
        subtitle: this.normalizeNullableText(dto.subtitle),
        previewImage: this.normalizeNullableText(dto.previewImage),
        content: serializeArticleContent(dto.content),
        status: ArticleStatus.DRAFT,
        author: {
          connect: {
            id: authorId,
          },
        },
        topics: {
          connect: topicIds.map((topicId) => ({ id: topicId })),
        },
      },
      select: articleSelect,
    });

    return this.toArticleResponse(article);
  }

  async listMine(
    authorId: string,
    query: ListMyArticlesQueryDto,
  ): Promise<PaginatedArticlesResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.ArticleWhereInput = {
      authorId,
      ...(query.status ? { status: query.status } : {}),
    };

    const [total, articles] = await Promise.all([
      this.prisma.article.count({ where }),
      this.prisma.article.findMany({
        where,
        select: articleSelect,
        orderBy: {
          updatedAt: 'desc',
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items: articles.map((article) => this.toArticleResponse(article)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findReadableById(
    articleId: string,
    currentUserId?: string,
  ): Promise<ArticleResponseDto> {
    const article = await this.getArticleByIdOrThrow(articleId);

    if (
      article.status !== ArticleStatus.PUBLISHED &&
      article.authorId !== currentUserId
    ) {
      throw new NotFoundException('Article not found.');
    }

    return this.toArticleResponse(article);
  }

  async update(
    authorId: string,
    articleId: string,
    dto: UpdateArticleDto,
  ): Promise<ArticleResponseDto> {
    const existingArticle = await this.getArticleByIdOrThrow(articleId);
    this.assertAuthor(existingArticle, authorId);

    const data: Prisma.ArticleUpdateInput = {};

    if (dto.title !== undefined) {
      data.title = this.normalizeTitle(dto.title);
    }

    if (dto.subtitle !== undefined) {
      data.subtitle = this.normalizeNullableText(dto.subtitle);
    }

    if (dto.previewImage !== undefined) {
      data.previewImage = this.normalizeNullableText(dto.previewImage);
    }

    if (dto.content !== undefined) {
      data.content = serializeArticleContent(dto.content);
    }

    if (dto.topicIds !== undefined) {
      const topicIds = this.normalizeTopicIds(dto.topicIds);
      await this.ensureTopicsExist(topicIds);
      data.topics = {
        set: topicIds.map((topicId) => ({ id: topicId })),
      };
    }

    if (Object.keys(data).length === 0) {
      return this.toArticleResponse(existingArticle);
    }

    const updatedArticle = await this.prisma.article.update({
      where: {
        id: articleId,
      },
      data,
      select: articleSelect,
    });

    return this.toArticleResponse(updatedArticle);
  }

  async publish(
    authorId: string,
    articleId: string,
  ): Promise<ArticleResponseDto> {
    const article = await this.getArticleByIdOrThrow(articleId);
    this.assertAuthor(article, authorId);

    if (
      article.title.trim().length === 0 ||
      !articleHasPublishableContent(article.content)
    ) {
      throw new BadRequestException(
        'An article must have a non-empty title and at least one content block before publishing.',
      );
    }

    const publishedArticle = await this.prisma.article.update({
      where: {
        id: articleId,
      },
      data: {
        status: ArticleStatus.PUBLISHED,
        scheduledAt: null,
      },
      select: articleSelect,
    });

    return this.toArticleResponse(publishedArticle);
  }

  async unpublish(
    authorId: string,
    articleId: string,
  ): Promise<ArticleResponseDto> {
    const article = await this.getArticleByIdOrThrow(articleId);
    this.assertAuthor(article, authorId);

    const unpublishedArticle = await this.prisma.article.update({
      where: {
        id: articleId,
      },
      data: {
        status: ArticleStatus.DRAFT,
        scheduledAt: null,
      },
      select: articleSelect,
    });

    return this.toArticleResponse(unpublishedArticle);
  }

  async delete(
    authorId: string,
    articleId: string,
  ): Promise<SuccessMessageResponseDto> {
    const article = await this.getArticleByIdOrThrow(articleId);
    this.assertAuthor(article, authorId);

    await this.prisma.article.delete({
      where: {
        id: articleId,
      },
      select: {
        id: true,
      },
    });

    return {
      ok: true,
      message: 'Article deleted successfully.',
    };
  }

  private async getArticleByIdOrThrow(
    articleId: string,
  ): Promise<ArticleRecord> {
    const article = await this.prisma.article.findUnique({
      where: {
        id: articleId,
      },
      select: articleSelect,
    });

    if (article === null) {
      throw new NotFoundException('Article not found.');
    }

    return article;
  }

  private assertAuthor(article: ArticleRecord, authorId: string): void {
    if (article.authorId !== authorId) {
      throw new ForbiddenException(
        'Only the article author can perform this action.',
      );
    }
  }

  private async ensureTopicsExist(topicIds: string[]): Promise<void> {
    if (topicIds.length === 0) {
      return;
    }

    const topics = await this.prisma.topic.findMany({
      where: {
        id: {
          in: topicIds,
        },
      },
      select: {
        id: true,
      },
    });

    if (topics.length !== topicIds.length) {
      throw new NotFoundException('One or more provided topics do not exist.');
    }
  }

  private normalizeTopicIds(topicIds: string[] | undefined): string[] {
    return Array.from(new Set(topicIds ?? []));
  }

  private normalizeTitle(value: string | null | undefined): string {
    return typeof value === 'string' ? value.trim() : '';
  }

  private normalizeNullableText(
    value: string | null | undefined,
  ): string | null {
    if (typeof value !== 'string') {
      return null;
    }

    const trimmedValue = value.trim();
    return trimmedValue.length > 0 ? trimmedValue : null;
  }

  private toArticleResponse(article: ArticleRecord): ArticleResponseDto {
    return {
      id: article.id,
      title: article.title,
      subtitle: article.subtitle,
      previewImage: article.previewImage,
      content: parseArticleContent(article.content),
      status: article.status,
      scheduledAt: article.scheduledAt,
      author: article.author,
      topics: article.topics,
      createdAt: article.createdAt,
      updatedAt: article.updatedAt,
    };
  }
}
