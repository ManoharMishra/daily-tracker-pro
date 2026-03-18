import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { AdminController } from '../admin.controller';
import { JwtAuthGuard } from '../../auth/guards/jwt.guard';
import { RolesGuard } from '../../../common/roles/roles.guard';
import { Role } from '../../../common/roles/role.enum';

const JWT_SECRET = 'admin-integration-test-secret';

describe('AdminController (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: JWT_SECRET,
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [AdminController],
      providers: [RolesGuard],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (ctx: any) => {
          const req = ctx.switchToHttp().getRequest();
          const auth = req.headers?.authorization;
          if (!auth?.startsWith('Bearer ')) return false;
          try {
            const payload = jwtService.verify(auth.slice(7));
            req.user = {
              userId: payload.sub,
              email: payload.email,
              role: payload.role,
            };
            return true;
          } catch {
            return false;
          }
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    jwtService = moduleFixture.get<JwtService>(JwtService);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('returns 403 for non-admin (EMPLOYEE) on GET /admin', async () => {
    const token = jwtService.sign({
      sub: 'user-1',
      email: 'employee@example.com',
      role: Role.EMPLOYEE,
    });

    const res = await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);

    expect(res.status).toBe(403);
  });

  it('returns 403 for MANAGER on GET /admin when only ADMIN is allowed', async () => {
    const token = jwtService.sign({
      sub: 'user-2',
      email: 'manager@example.com',
      role: Role.MANAGER,
    });

    await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('returns 200 for ADMIN on GET /admin', async () => {
    const token = jwtService.sign({
      sub: 'admin-1',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });

    const res = await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body).toMatchObject({ ok: true, message: expect.any(String) });
  });
});
