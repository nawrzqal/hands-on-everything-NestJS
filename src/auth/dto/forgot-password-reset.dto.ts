import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsStrongPassword, MaxLength, MinLength } from 'class-validator';

export class ForgotPasswordResetDto {
  @ApiProperty({
    example: '0ca145a8c3714de0bb8bb57e06dbdbf1e21ef50ec82df7df3350dc06fb2f2d28341904832f9fb2f0',
    description: 'Opaque reset token returned after successful OTP verification.',
  })
  @IsString()
  @MinLength(32)
  @MaxLength(256)
  resetToken!: string;

  @ApiProperty({
    example: 'An0ther!Str0ngPass',
    description: 'New strong password that replaces the current one.',
    format: 'password',
  })
  @IsStrongPassword({
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 1,
  })
  @MaxLength(128)
  newPassword!: string;
}
