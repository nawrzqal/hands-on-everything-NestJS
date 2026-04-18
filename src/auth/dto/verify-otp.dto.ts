import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, Matches, MaxLength } from 'class-validator';

export class VerifyOtpDto {
  @ApiProperty({
    example: 'editor@example.com',
    description: 'Email associated with the OTP challenge.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({
    example: '482193',
    description: 'Six-digit one-time password.',
  })
  @Matches(/^\d{6}$/)
  otp!: string;
}
