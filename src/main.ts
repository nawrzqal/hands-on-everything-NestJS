import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { setupSwagger } from './common/swagger/swagger.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const allowedOrigins = configService.get<string[]>('cors.allowedOrigins', { infer: true }) ?? ['*'];
  const allowAllOrigins = allowedOrigins.includes('*');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableCors({
    origin: allowAllOrigins ? true : allowedOrigins,
    credentials: true,
  });

  setupSwagger(app, configService);

  await app.listen(configService.get<number>('app.port', { infer: true }) ?? 3000);
}

void bootstrap();
