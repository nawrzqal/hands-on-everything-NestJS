import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  Validate,
  ValidateNested,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

export const ARTICLE_BLOCK_TYPES = [
  'paragraph',
  'heading',
  'quote',
  'image',
  'embed',
  'code',
] as const;

export const ARTICLE_MARK_TYPES = ['bold', 'link'] as const;

export type ArticleBlockType = (typeof ARTICLE_BLOCK_TYPES)[number];
export type ArticleMarkType = (typeof ARTICLE_MARK_TYPES)[number];

const TEXT_BLOCK_TYPES = new Set<ArticleBlockType>([
  'paragraph',
  'heading',
  'quote',
]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function hasOnlyKeys(
  value: Record<string, unknown>,
  allowedKeys: ReadonlySet<string>,
): boolean {
  return Object.keys(value).every((key) => allowedKeys.has(key));
}

function hasValidMarks(block: Record<string, unknown>, text: string): boolean {
  const marks = block.marks;

  if (marks === undefined) {
    return true;
  }

  if (!Array.isArray(marks)) {
    return false;
  }

  return marks.every((mark) => {
    if (!isObject(mark)) {
      return false;
    }

    if (!hasOnlyKeys(mark, new Set(['type', 'from', 'to', 'href']))) {
      return false;
    }

    if (!ARTICLE_MARK_TYPES.includes(mark.type as ArticleMarkType)) {
      return false;
    }

    if (
      !Number.isInteger(mark.from) ||
      !Number.isInteger(mark.to) ||
      (mark.from as number) < 0 ||
      (mark.to as number) <= (mark.from as number) ||
      (mark.to as number) > text.length
    ) {
      return false;
    }

    if (mark.type === 'link') {
      return isHttpUrl(mark.href);
    }

    return mark.href === undefined;
  });
}

function isValidTextBlock(
  block: Record<string, unknown>,
  type: ArticleBlockType,
): boolean {
  const allowedKeys =
    type === 'heading'
      ? new Set(['type', 'text', 'level', 'marks'])
      : new Set(['type', 'text', 'marks']);

  if (!hasOnlyKeys(block, allowedKeys) || typeof block.text !== 'string') {
    return false;
  }

  if (type === 'heading' && ![1, 2, 3].includes(block.level as number)) {
    return false;
  }

  return type !== 'heading' || Number.isInteger(block.level);
}

function isValidMediaBlock(
  block: Record<string, unknown>,
  allowedKeys: ReadonlySet<string>,
): boolean {
  return hasOnlyKeys(block, allowedKeys) && isHttpUrl(block.url);
}

function isValidCodeBlock(block: Record<string, unknown>): boolean {
  return (
    hasOnlyKeys(block, new Set(['type', 'language', 'code'])) &&
    typeof block.code === 'string' &&
    (block.language === undefined || typeof block.language === 'string')
  );
}

@ValidatorConstraint({ name: 'articleContentBlocks', async: false })
export class ArticleContentBlocksValidator implements ValidatorConstraintInterface {
  validate(blocks: unknown): boolean {
    if (!Array.isArray(blocks)) {
      return false;
    }

    return blocks.every((block) => {
      if (
        !isObject(block) ||
        !ARTICLE_BLOCK_TYPES.includes(block.type as ArticleBlockType)
      ) {
        return false;
      }

      const type = block.type as ArticleBlockType;

      if (TEXT_BLOCK_TYPES.has(type)) {
        return (
          isValidTextBlock(block, type) &&
          hasValidMarks(block, block.text as string)
        );
      }

      if (type === 'image') {
        return isValidMediaBlock(block, new Set(['type', 'url', 'caption']));
      }

      if (type === 'embed') {
        return isValidMediaBlock(block, new Set(['type', 'url']));
      }

      return isValidCodeBlock(block);
    });
  }

  defaultMessage(): string {
    return 'content.blocks contains invalid block data for its type.';
  }
}

export class ArticleContentMarkDto {
  @ApiProperty({ enum: ARTICLE_MARK_TYPES, example: 'bold' })
  @IsIn(ARTICLE_MARK_TYPES)
  type!: ArticleMarkType;

  @ApiProperty({ example: 0, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  from!: number;

  @ApiProperty({ example: 7, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  to!: number;

  @ApiPropertyOptional({
    example: 'https://example.com',
    description: 'Required when mark type is link.',
  })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(1000)
  href?: string;
}

export class ArticleContentBlockDto {
  @ApiProperty({ enum: ARTICLE_BLOCK_TYPES, example: 'paragraph' })
  @IsIn(ARTICLE_BLOCK_TYPES)
  type!: ArticleBlockType;

  @ApiPropertyOptional({ example: 'Writing on Stellora', maxLength: 20000 })
  @IsOptional()
  @IsString()
  @MaxLength(20000)
  text?: string;

  @ApiPropertyOptional({ example: 1, minimum: 1, maximum: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3)
  level?: number;

  @ApiPropertyOptional({
    example: 'https://example.com/photo.jpg',
    maxLength: 1000,
  })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(1000)
  url?: string;

  @ApiPropertyOptional({ example: 'Optional caption', maxLength: 180 })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  caption?: string;

  @ApiPropertyOptional({ example: 'ts', maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9_+#.-]+$/)
  language?: string;

  @ApiPropertyOptional({ example: "console.log('hello');", maxLength: 50000 })
  @IsOptional()
  @IsString()
  @MaxLength(50000)
  code?: string;

  @ApiPropertyOptional({ type: () => [ArticleContentMarkDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ArticleContentMarkDto)
  marks?: ArticleContentMarkDto[];
}

export class ArticleContentDto {
  @ApiProperty({ example: 1, description: 'Rich content contract version.' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1)
  version!: 1;

  @ApiProperty({ type: () => [ArticleContentBlockDto] })
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ArticleContentBlockDto)
  @Validate(ArticleContentBlocksValidator)
  blocks!: ArticleContentBlockDto[];
}
