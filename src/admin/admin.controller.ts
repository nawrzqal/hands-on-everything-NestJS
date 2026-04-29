import {
  Body,
  Controller,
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
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdminService } from './admin.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import {
  AdminUserResponseDto,
  PaginatedAdminUsersResponseDto,
} from './dto/admin-user-response.dto';
import { ListAdminUsersQueryDto } from './dto/list-admin-users-query.dto';

@ApiTags('admin-users')
@ApiBearerAuth()
@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  @ApiOperation({ summary: 'List users with pagination, filters, and search.' })
  @ApiOkResponse({
    description: 'Users were fetched successfully.',
    type: PaginatedAdminUsersResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Invalid query parameters.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Access token is invalid.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Admin role is required.',
  })
  async listUsers(
    @Query() query: ListAdminUsersQueryDto,
  ): Promise<PaginatedAdminUsersResponseDto> {
    return this.adminService.listUsers(query);
  }

  @Patch(':id/block')
  @ApiOperation({
    summary: 'Toggle blocked status for a user and revoke all active sessions.',
  })
  @ApiOkResponse({
    description: 'User blocked status was updated successfully.',
    type: AdminUserResponseDto,
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Invalid user id format.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Access token is invalid.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Admin role is required.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'User was not found.',
  })
  async toggleUserBlock(
    @Param('id', ParseUUIDPipe) userId: string,
  ): Promise<AdminUserResponseDto> {
    return this.adminService.toggleUserBlock(userId);
  }

  @Post('create-admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a verified admin account directly.' })
  @ApiBody({ type: CreateAdminDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Admin account was created successfully.',
    type: AdminUserResponseDto,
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
    description: 'Admin role is required.',
  })
  async createAdmin(
    @Body() dto: CreateAdminDto,
  ): Promise<AdminUserResponseDto> {
    return this.adminService.createAdmin(dto);
  }
}
