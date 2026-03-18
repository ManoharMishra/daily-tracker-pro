import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../auth.service';
import { PrismaService } from '../../../prisma/prisma.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findUnique: jest.fn(),
              create: jest.fn(),
            },
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('signed-jwt'),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('buildAuthResponse should include user.role', () => {
    const user: any = {
      id: 'user-id',
      email: 'test@example.com',
      name: 'Test User',
      role: 'EMPLOYEE',
      passwordHash: 'hashed',
    };

    const result = (service as any).buildAuthResponse(user);

    expect(result).toHaveProperty('accessToken');
    expect(result).toHaveProperty('user');
    expect(result.user).toMatchObject({
      id: user.id,
      email: user.email,
      role: user.role,
    });
  });
});

