import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { SuccessMessageResponseDto } from '../../common/dto/success-response.dto';

export class AuthenticatedUserResponseDto {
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

  @ApiProperty({ example: false })
  isVerified!: boolean;

  @ApiPropertyOptional({
    example: 'https://cdn.example.com/avatars/editor.png',
  })
  avatarUrl?: string | null;

  @ApiPropertyOptional({
    example: 'Curating stories about product and culture.',
  })
  shortBio?: string | null;
}

export class SignupResponseDto extends SuccessMessageResponseDto {
  @ApiProperty({ example: 'editor@example.com' })
  email!: string;

  @ApiProperty({
    example: '2026-04-18T18:30:00.000Z',
    description: 'OTP expiration timestamp in ISO-8601 format.',
  })
  otpExpiresAt!: Date;
}

export class AuthTokensResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.access',
    description: 'JWT access token sent as Bearer token for protected requests.',
  })
  accessToken!: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.refresh',
    description: 'JWT refresh token.',
  })
  refreshToken!: string;

  @ApiProperty({ type: () => AuthenticatedUserResponseDto })
  user!: AuthenticatedUserResponseDto;
}

export class OtpRequestResponseDto extends SuccessMessageResponseDto {
  @ApiProperty({
    example: '2026-04-18T18:30:00.000Z',
    description: 'OTP expiration timestamp in ISO-8601 format.',
  })
  otpExpiresAt!: Date;
}

export class PasswordResetVerificationResponseDto extends SuccessMessageResponseDto {
  @ApiProperty({
    example: '0ca145a8c3714de0bb8bb57e06dbdbf1e21ef50ec82df7df3350dc06fb2f2d28341904832f9fb2f0',
    description: 'Opaque reset token required by POST /auth/forgot-password/reset.',
  })
  resetToken!: string;
}
