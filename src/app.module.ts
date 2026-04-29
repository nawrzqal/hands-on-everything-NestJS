import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import appConfig, { validateEnvironment } from './config/app.config';
import authConfig from './config/auth.config';
import businessConfig from './config/business.config';
import { HealthCheckResponseDto } from './common/dto/success-response.dto';
import corsConfig from './config/cors.config';
import databaseConfig from './config/database.config';
import { AuthModule } from './auth/auth.module';
import { ArticlesModule } from './articles/articles.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AdminModule } from './admin/admin.module';

@ApiTags('health')
@Controller()
class HealthController {
  @Get()
  @ApiOperation({ summary: 'API root probe.' })
  @ApiOkResponse({
    description: 'Service is reachable.',
    type: HealthCheckResponseDto,
  })
  getRoot(): HealthCheckResponseDto {
    return { ok: true };
  }

  @Get('health')
  @ApiOperation({ summary: 'Simple readiness and liveness probe.' })
  @ApiOkResponse({
    description: 'Service is healthy.',
    type: HealthCheckResponseDto,
  })
  getHealth(): HealthCheckResponseDto {
    return { ok: true };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [appConfig, databaseConfig, authConfig, corsConfig, businessConfig],
      validate: validateEnvironment,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ArticlesModule,
    AdminModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
