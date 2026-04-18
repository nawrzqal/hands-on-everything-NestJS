import { ApiProperty } from '@nestjs/swagger';

export class SuccessMessageResponseDto {
  @ApiProperty({
    description: 'Indicates that the request completed successfully.',
    example: true,
    default: true,
  })
  ok!: true;

  @ApiProperty({
    description: 'Human-readable success message.',
    example: 'Operation completed successfully.',
  })
  message!: string;
}

export class HealthCheckResponseDto {
  @ApiProperty({
    description: 'Indicates that the service is healthy and reachable.',
    example: true,
    default: true,
  })
  ok!: true;
}
