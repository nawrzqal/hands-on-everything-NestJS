import { ApiPropertyOptional } from '@nestjs/swagger';
import { ArticleStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/query-patterns.dto';

export class ListMyArticlesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: ArticleStatus,
    example: ArticleStatus.DRAFT,
    description:
      'Optional status filter for the authenticated author articles.',
  })
  @IsOptional()
  @IsEnum(ArticleStatus)
  status?: ArticleStatus;
}
