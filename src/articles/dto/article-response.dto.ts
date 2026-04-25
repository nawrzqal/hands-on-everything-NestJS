import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArticleStatus } from '@prisma/client';
import { ArticleContentDto } from './article-content.dto';

export class ArticleAuthorResponseDto {
  @ApiProperty({ example: 'a0ebc25b-8b9b-420e-b8ef-ccfd7fc43926' })
  id!: string;

  @ApiProperty({ example: 'editor' })
  username!: string;

  @ApiProperty({ example: 'Ava' })
  firstName!: string;

  @ApiProperty({ example: 'Stone' })
  lastName!: string;

  @ApiPropertyOptional({
    example: 'https://cdn.example.com/avatars/editor.png',
  })
  avatarUrl?: string | null;

  @ApiPropertyOptional({ example: 'Writing about product and creator tools.' })
  shortBio?: string | null;
}

export class ArticleTopicResponseDto {
  @ApiProperty({ example: '8f450f92-eb18-4a2f-9155-7f08d6ef67cb' })
  id!: string;

  @ApiProperty({ example: 'Technology' })
  name!: string;
}

export class ArticleResponseDto {
  @ApiProperty({ example: '1b7d76c4-0fb7-420d-b48f-cd65b35f4d9f' })
  id!: string;

  @ApiProperty({ example: 'My first article' })
  title!: string;

  @ApiPropertyOptional({ example: 'Optional short subtitle' })
  subtitle?: string | null;

  @ApiPropertyOptional({ example: 'https://example.com/cover.jpg' })
  previewImage?: string | null;

  @ApiPropertyOptional({ type: () => ArticleContentDto })
  content?: ArticleContentDto | null;

  @ApiProperty({ enum: ArticleStatus, example: ArticleStatus.DRAFT })
  status!: ArticleStatus;

  @ApiPropertyOptional({
    example: '2026-04-25T12:00:00.000Z',
    description: 'Reserved for scheduled publishing.',
  })
  scheduledAt?: Date | null;

  @ApiProperty({ type: () => ArticleAuthorResponseDto })
  author!: ArticleAuthorResponseDto;

  @ApiProperty({ type: () => [ArticleTopicResponseDto] })
  topics!: ArticleTopicResponseDto[];

  @ApiProperty({ example: '2026-04-25T10:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-04-25T10:10:00.000Z' })
  updatedAt!: Date;
}

export class ArticlePaginationMetaResponseDto {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 3 })
  totalPages!: number;
}

export class PaginatedArticlesResponseDto {
  @ApiProperty({ type: () => [ArticleResponseDto] })
  items!: ArticleResponseDto[];

  @ApiProperty({ type: () => ArticlePaginationMetaResponseDto })
  meta!: ArticlePaginationMetaResponseDto;
}
