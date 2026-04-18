import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsStrongPassword, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({
    example: 'Str0ng!Passw0rd',
    format: 'password',
    description: 'Current password used to verify the user identity.',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  oldPassword!: string;

  @ApiProperty({
    example: 'An0ther!Str0ngPass',
    format: 'password',
    description: 'Replacement password that will be hashed before storage.',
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
