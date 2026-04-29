import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class AdminUserResponseDto {
  @ApiProperty({ example: 'a0ebc25b-8b9b-420e-b8ef-ccfd7fc43926' })
  id!: string;

  @ApiProperty({ example: 'editor@example.com' })
  email!: string;

  @ApiProperty({ example: 'editor' })
  username!: string;

  @ApiProperty({ example: 'Ava' })
  firstName!: string;

  @ApiProperty({ example: 'Stone' })
  lastName!: string;

  @ApiProperty({ enum: Role, example: Role.USER })
  role!: Role;

  @ApiProperty({ example: true })
  isVerified!: boolean;

  @ApiProperty({ example: false })
  isBlocked!: boolean;

  @ApiProperty({ example: '2026-04-25T10:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-04-25T10:10:00.000Z' })
  updatedAt!: Date;
}

export class AdminUsersPaginationMetaResponseDto {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 3 })
  totalPages!: number;
}

export class PaginatedAdminUsersResponseDto {
  @ApiProperty({ type: () => [AdminUserResponseDto] })
  items!: AdminUserResponseDto[];

  @ApiProperty({ type: () => AdminUsersPaginationMetaResponseDto })
  meta!: AdminUsersPaginationMetaResponseDto;
}
