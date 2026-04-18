import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({
    description: 'Indicates that the request failed.',
    example: false,
    default: false,
  })
  ok!: false;

  @ApiProperty({
    description: 'HTTP status code returned by the API.',
    example: 400,
  })
  statusCode!: number;

  @ApiProperty({
    description:
      'Human-readable error message. Validation failures may include multiple messages.',
    oneOf: [
      { type: 'string', example: 'Invalid credentials.' },
      {
        type: 'array',
        items: { type: 'string' },
        example: ['username must be longer than or equal to 3 characters'],
      },
    ],
  })
  message!: string | string[];

  @ApiPropertyOptional({
    description: 'Optional machine-readable reason code.',
    example: 'invalid_credentials',
  })
  reason?: string;
}

export class ValidationErrorResponseDto extends ErrorResponseDto {
  @ApiProperty({
    description: 'Validation error messages.',
    type: [String],
    example: ['password must not contain spaces'],
  })
  declare message: string[];
}
