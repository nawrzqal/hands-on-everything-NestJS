import {
  ExecutionContext,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import request from 'supertest';
import { AdminController } from '../src/admin/admin.controller';
import { AdminService } from '../src/admin/admin.service';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard';
import { RolesGuard } from '../src/common/guards/roles.guard';

const adminServiceMock = {
  listUsers: jest.fn(),
  createAdmin: jest.fn(),
};

const jwtAuthGuardMock = {
  canActivate(context: ExecutionContext): boolean {
    const requestObject = context.switchToHttp().getRequest<{
      user?: {
        userId: string;
        email: string;
        role: Role;
        sessionVersion: number;
      };
    }>();

    requestObject.user = {
      userId: 'admin-1',
      email: 'admin@example.com',
      role: Role.ADMIN,
      sessionVersion: 1,
    };

    return true;
  },
};

const rolesGuardMock = {
  canActivate: (): boolean => true,
};

function getHttpServer(app: INestApplication): Parameters<typeof request>[0] {
  return app.getHttpServer() as Parameters<typeof request>[0];
}

describe('AdminController (integration)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        {
          provide: AdminService,
          useValue: adminServiceMock,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(jwtAuthGuardMock)
      .overrideGuard(RolesGuard)
      .useValue(rolesGuardMock)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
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

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('transforms query parameters before they reach the admin service', async () => {
    adminServiceMock.listUsers.mockResolvedValue({
      items: [
        {
          id: 'user-1',
          email: 'editor@example.com',
          username: 'editor',
          firstName: 'Ava',
          lastName: 'Stone',
          role: Role.USER,
          isVerified: true,
          isBlocked: false,
          createdAt: new Date('2026-04-29T10:00:00.000Z'),
          updatedAt: new Date('2026-04-29T10:05:00.000Z'),
        },
      ],
      meta: {
        page: 2,
        limit: 10,
        total: 1,
        totalPages: 1,
      },
    });

    await request(getHttpServer(app))
      .get('/api/admin/users')
      .query({
        page: '2',
        limit: '10',
        role: Role.USER,
        isVerified: 'true',
        isBlocked: 'false',
        search: '  ava stone  ',
      })
      .expect(200)
      .expect(({ body }: { body: Record<string, unknown> }) => {
        expect(body.meta).toEqual({
          page: 2,
          limit: 10,
          total: 1,
          totalPages: 1,
        });
      });

    expect(adminServiceMock.listUsers).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        limit: 10,
        role: Role.USER,
        isVerified: true,
        isBlocked: false,
        search: 'ava stone',
      }),
    );
  });

  it('applies body transforms before creating an admin user', async () => {
    adminServiceMock.createAdmin.mockResolvedValue({
      id: 'admin-2',
      email: 'admin@example.com',
      username: 'admin',
      firstName: 'Ava',
      lastName: 'Stone',
      role: Role.ADMIN,
      isVerified: true,
      isBlocked: false,
      createdAt: new Date('2026-04-29T10:00:00.000Z'),
      updatedAt: new Date('2026-04-29T10:00:00.000Z'),
    });

    await request(getHttpServer(app))
      .post('/api/admin/users/create-admin')
      .send({
        email: '  ADMIN@EXAMPLE.COM  ',
        firstName: '  Ava  ',
        lastName: '  Stone  ',
        password: 'Str0ng!Passw0rd',
      })
      .expect(201)
      .expect(({ body }: { body: Record<string, unknown> }) => {
        expect(body.email).toBe('admin@example.com');
        expect(body.firstName).toBe('Ava');
        expect(body.lastName).toBe('Stone');
      });

    expect(adminServiceMock.createAdmin).toHaveBeenCalledWith({
      email: 'admin@example.com',
      firstName: 'Ava',
      lastName: 'Stone',
      password: 'Str0ng!Passw0rd',
    });
  });

  it('rejects invalid payloads before reaching the admin service', async () => {
    await request(getHttpServer(app))
      .post('/api/admin/users/create-admin')
      .send({
        email: 'not-an-email',
        firstName: 'Ava',
        lastName: 'Stone',
        password: 'weak',
        unexpected: 'value',
      })
      .expect(400)
      .expect(({ body }: { body: Record<string, unknown> }) => {
        expect(body.ok).toBe(false);
        expect(body.statusCode).toBe(400);
        expect(body.message).toEqual(
          expect.arrayContaining([
            'email must be an email',
            'password is not strong enough',
            'property unexpected should not exist',
          ]),
        );
      });

    expect(adminServiceMock.createAdmin).not.toHaveBeenCalled();
  });
});
