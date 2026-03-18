import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { TaskController } from '../task.controller';
import { TaskService } from '../task.service';
import { JwtAuthGuard } from '../../auth/guards/jwt.guard';
import { RolesGuard } from '../../../common/roles/roles.guard';
import { Role } from '../../../common/roles/role.enum';

const JWT_SECRET = 'task-integration-test-secret';

describe('TaskController (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;

  const createdTask = {
    id: 'task-1',
    title: 'Deploy fix',
    description: null,
    assignedToUserId: 'emp-1',
    assignedToUser: { id: 'emp-1', email: 'e@test.com', name: 'Employee' },
    createdByUserId: 'mgr-1',
    createdByUser: { id: 'mgr-1', email: 'm@test.com', name: 'Manager' },
    dueDate: null,
    status: 'OPEN',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: JWT_SECRET,
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [TaskController],
      providers: [
        RolesGuard,
        {
          provide: TaskService,
          useValue: {
            create: jest.fn().mockResolvedValue(createdTask),
            getMyAssigned: jest.fn().mockResolvedValue([createdTask]),
          },
        },
      ],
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

  it('manager can create task (POST /tasks/create)', async () => {
    const token = jwtService.sign({
      sub: 'mgr-1',
      email: 'manager@test.com',
      role: Role.MANAGER,
    });

    const res = await request(app.getHttpServer())
      .post('/tasks/create')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Deploy fix',
        assignedToUserId: 'emp-1',
      })
      .expect(201);

    expect(res.body).toMatchObject({
      id: 'task-1',
      title: 'Deploy fix',
      assignedToUserId: 'emp-1',
      createdByUserId: 'mgr-1',
      status: 'OPEN',
    });
  });

  it('employee sees assigned task (GET /tasks/my)', async () => {
    const token = jwtService.sign({
      sub: 'emp-1',
      email: 'employee@test.com',
      role: Role.EMPLOYEE,
    });

    const res = await request(app.getHttpServer())
      .get('/tasks/my')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      id: 'task-1',
      assignedToUserId: 'emp-1',
      title: 'Deploy fix',
    });
  });

  it('employee cannot create task (POST /tasks/create returns 403)', async () => {
    const token = jwtService.sign({
      sub: 'emp-1',
      email: 'employee@test.com',
      role: Role.EMPLOYEE,
    });

    await request(app.getHttpServer())
      .post('/tasks/create')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'X', assignedToUserId: 'other' })
      .expect(403);
  });
});
