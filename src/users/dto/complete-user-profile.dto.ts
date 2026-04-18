import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CompleteUserProfileDto {
  @ApiProperty({
    example: 'Writing about product strategy, design systems, and creator tools.',
    maxLength: 160,
    description: 'Short public bio shown on the user profile.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(160)
  bio!: string;

  @ApiPropertyOptional({
    example: 'https://cdn.example.com/avatars/editor.png',
    description: 'Public avatar image URL.',
  })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  avatarUrl?: string;

  @ApiProperty({
    example: [
      '8f450f92-eb18-4a2f-9155-7f08d6ef67cb',
      '47ae3f8e-d35c-4e91-ab6f-8297ce5c9af6',
    ],
    description: 'Preferred topic identifiers to associate with the user.',
    type: [String],
  })
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(20)
  @IsUUID('4', { each: true })
  topicIds!: string[];
}
