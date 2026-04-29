import type { INestApplication } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const SWAGGER_DOC_PATH = 'docs';
export const SWAGGER_DOC_JSON_PATH = 'docs-json';

interface SwaggerSetupResult {
  backendUrl: string;
  swaggerUrl: string;
}

export function setupSwagger(
  app: INestApplication,
  configService: ConfigService,
): SwaggerSetupResult {
  const configuredPort: unknown = configService.get('app.port', {
    infer: true,
  });
  const port = typeof configuredPort === 'number' ? configuredPort : 3000;
  const backendUrl = `http://localhost:${port}`;

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('CMS Social Platform API')
      .setDescription(
        'Authentication, account setup, and user profile management APIs.',
      )
      .setVersion('1.0.0')
      .addServer(backendUrl, 'Local development')
      .addTag('health', 'Readiness and liveness checks')
      .addTag('auth', 'Authentication and password recovery')
      .addTag('users', 'Authenticated user profile management')
      .addTag('admin-users', 'Admin-only user management')
      .addTag('articles', 'Article authoring and public reading')
      .addBearerAuth()
      .build(),
    {
      deepScanRoutes: true,
    },
  );

  SwaggerModule.setup(SWAGGER_DOC_PATH, app, document, {
    useGlobalPrefix: true,
    customSiteTitle: 'CMS API Swagger',
    jsonDocumentUrl: SWAGGER_DOC_JSON_PATH,
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'none',
      filter: true,
    },
  });

  return {
    backendUrl,
    swaggerUrl: `${backendUrl}/api/${SWAGGER_DOC_PATH}`,
  };
}
