import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class TopicSummaryResponseDto {
  @ApiProperty({ example: '8f450f92-eb18-4a2f-9155-7f08d6ef67cb' })
  id!: string;

  @ApiProperty({ example: 'Engineering' })
  name!: string;
}

export class UserProfileResponseDto {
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

  @ApiPropertyOptional({
    example: 'Writing about product strategy, design systems, and creator tools.',
  })
  shortBio?: string | null;

  @ApiPropertyOptional({
    example: 'https://cdn.example.com/avatars/editor.png',
  })
  avatarUrl?: string | null;

  @ApiProperty({ type: () => [TopicSummaryResponseDto] })
  preferredTopics!: TopicSummaryResponseDto[];
}
