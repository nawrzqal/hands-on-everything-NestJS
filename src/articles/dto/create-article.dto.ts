import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ArticleContentDto } from './article-content.dto';

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class CreateArticleDto {
  @ApiPropertyOptional({ example: 'My first article', maxLength: 180 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MaxLength(180)
  title?: string | null;

  @ApiPropertyOptional({ example: 'Optional short subtitle', maxLength: 140 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsString()
  @MaxLength(140)
  subtitle?: string | null;

  @ApiPropertyOptional({
    example: 'https://example.com/cover.jpg',
    maxLength: 1000,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimString(value))
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(1000)
  previewImage?: string | null;

  @ApiPropertyOptional({
    example: [
      '8f450f92-eb18-4a2f-9155-7f08d6ef67cb',
      '47ae3f8e-d35c-4e91-ab6f-8297ce5c9af6',
    ],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(10)
  @IsUUID('4', { each: true })
  topicIds?: string[];

  @ApiPropertyOptional({ type: () => ArticleContentDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ArticleContentDto)
  content?: ArticleContentDto | null;
}
