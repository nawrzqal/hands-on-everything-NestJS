import { Transform } from 'class-transformer';
import { Role } from '@prisma/client';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/query-patterns.dto';

function parseOptionalBoolean(value: unknown): unknown {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();

    if (normalized === 'true') {
      return true;
    }

    if (normalized === 'false') {
      return false;
    }
  }

  return value;
}

type BooleanTransformContext = {
  value: unknown;
  obj?: Record<string, unknown>;
  key: string;
};

export class ListAdminUsersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: Role,
    example: Role.USER,
    description: 'Filter users by role.',
  })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({
    example: true,
    description: 'Filter users by verification status.',
  })
  @IsOptional()
  @Transform(({ value, obj, key }: BooleanTransformContext) =>
    parseOptionalBoolean(obj?.[key] ?? value),
  )
  @IsBoolean()
  isVerified?: boolean;

  @ApiPropertyOptional({
    example: false,
    description: 'Filter users by blocked status.',
  })
  @IsOptional()
  @Transform(({ value, obj, key }: BooleanTransformContext) =>
    parseOptionalBoolean(obj?.[key] ?? value),
  )
  @IsBoolean()
  isBlocked?: boolean;

  @ApiPropertyOptional({
    example: 'ava stone',
    description: 'Search by email, username, first name, or last name.',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') {
      return value;
    }

    const trimmedValue = value.trim();
    return trimmedValue.length === 0 ? undefined : trimmedValue;
  })
  @IsString()
  @MaxLength(255)
  search?: string;
}
