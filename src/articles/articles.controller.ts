import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { GetCurrentUser } from '../common/decorators/current-user.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { SuccessMessageResponseDto } from '../common/dto/success-response.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard';
import { ArticlesService } from './articles.service';
import {
  ArticleResponseDto,
  PaginatedArticlesResponseDto,
} from './dto/article-response.dto';
import { CreateArticleDto } from './dto/create-article.dto';
import { ListMyArticlesQueryDto } from './dto/list-my-articles-query.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

@ApiTags('articles')
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create a draft article for the authenticated author.',
  })
  @ApiBody({ type: CreateArticleDto })
  @ApiCreatedResponse({
    description: 'Draft article was created.',
    type: ArticleResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Payload validation failed.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Access token is invalid.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'One or more topics were not found.',
  })
  async createDraft(
    @GetCurrentUser('userId') userId: string,
    @Body() dto: CreateArticleDto,
  ): Promise<ArticleResponseDto> {
    return this.articlesService.createDraft(userId, dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List authenticated author articles and drafts with pagination.',
  })
  @ApiOkResponse({
    description: 'Authenticated author articles were returned.',
    type: PaginatedArticlesResponseDto,
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Access token is invalid.',
  })
  async listMine(
    @GetCurrentUser('userId') userId: string,
    @Query() query: ListMyArticlesQueryDto,
  ): Promise<PaginatedArticlesResponseDto> {
    return this.articlesService.listMine(userId, query);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Read a published article, or read an authenticated author draft.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Article was returned.',
    type: ArticleResponseDto,
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Bearer token is invalid.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Article was not found or is not publicly readable.',
  })
  async findById(
    @Param('id', ParseUUIDPipe) articleId: string,
    @GetCurrentUser('userId') userId?: string,
  ): Promise<ArticleResponseDto> {
    return this.articlesService.findReadableById(articleId, userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an authenticated author article.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiBody({ type: UpdateArticleDto })
  @ApiOkResponse({
    description: 'Article was updated.',
    type: ArticleResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Payload validation failed.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Access token is invalid.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'User is not the article author.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Article or topic was not found.',
  })
  async update(
    @GetCurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) articleId: string,
    @Body() dto: UpdateArticleDto,
  ): Promise<ArticleResponseDto> {
    return this.articlesService.update(userId, articleId, dto);
  }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish an authenticated author article.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Article was published.',
    type: ArticleResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Article is missing a title or publishable content.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Access token is invalid.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'User is not the article author.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Article was not found.',
  })
  async publish(
    @GetCurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) articleId: string,
  ): Promise<ArticleResponseDto> {
    return this.articlesService.publish(userId, articleId);
  }

  @Post(':id/unpublish')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return an authenticated author article to draft.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Article was returned to draft.',
    type: ArticleResponseDto,
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Access token is invalid.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'User is not the article author.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Article was not found.',
  })
  async unpublish(
    @GetCurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) articleId: string,
  ): Promise<ArticleResponseDto> {
    return this.articlesService.unpublish(userId, articleId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete an authenticated author article.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({
    description: 'Article was deleted.',
    type: SuccessMessageResponseDto,
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Access token is invalid.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'User is not the article author.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Article was not found.',
  })
  async delete(
    @GetCurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) articleId: string,
  ): Promise<SuccessMessageResponseDto> {
    return this.articlesService.delete(userId, articleId);
  }
}
