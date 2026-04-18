import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Username after trimming and whitespace normalization.',
    example: 'admin',
    minLength: 3,
    maxLength: 100,
  })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  username!: string;

  @ApiProperty({
    description: 'Raw account password. Must not contain spaces.',
    example: 'admin123',
    minLength: 4,
    maxLength: 100,
    format: 'password',
  })
  @IsString()
  @MinLength(4)
  @MaxLength(100)
  @Matches(/^\S+$/)
  password!: string;
}
