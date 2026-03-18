import { Test, TestingModule } from '@nestjs/testing';
import { TaskService } from '../task.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateTaskDto } from '../dto/create-task.dto';
import { UserService } from '../../user/user.service';

describe('TaskService', () => {
  let service: TaskService;
  let prisma: PrismaService;

  const mockTask = {
    id: 'task-1',
    title: 'Review report',
    description: 'Q4 report',
    assignedTo: 'employee-1',
    createdBy: 'manager-1',
    trackerId: null,
    dueDate: new Date('2025-12-31'),
    status: 'OPEN',
    createdAt: new Date(),
    updatedAt: new Date(),
    assignedToUser: { id: 'employee-1', email: 'e@test.com', name: 'Employee' },
    createdByUser: { id: 'manager-1', email: 'm@test.com', name: 'Manager' },
    tracker: null,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TaskService,
        { provide: UserService, useValue: { getAllSubordinates: jest.fn(async () => []) } },
        {
          provide: PrismaService,
          useValue: {
            task: {
              create: jest.fn().mockResolvedValue(mockTask),
              findMany: jest.fn().mockResolvedValue([mockTask]),
            },
          },
        },
      ],
    }).compile();

    service = module.get<TaskService>(TaskService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('manager can create task with createdBy = req.user.id', async () => {
    const createdByUserId = 'manager-1';
    const dto: CreateTaskDto = {
      title: 'Review report',
      description: 'Q4 report',
      assignedToUserId: 'employee-1',
      dueDate: '2025-12-31',
    };

    const result = await service.create(createdByUserId, dto);

    expect(prisma.task.create).toHaveBeenCalledWith({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        assignedTo: dto.assignedToUserId,
        createdBy: createdByUserId,
        trackerId: null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
      include: {
        assignedToUser: { select: { id: true, email: true, name: true } },
        createdByUser: { select: { id: true, email: true, name: true } },
        tracker: { select: { id: true, authorId: true, date: true, status: true } },
      },
    });
    expect(result.id).toBe('task-1');
    expect(result.title).toBe('Review report');
    expect(result.assignedToUserId).toBe('employee-1');
    expect(result.createdByUserId).toBe('manager-1');
    expect(result.status).toBe('OPEN');
  });

  it('employee sees assigned tasks from getMyAssigned', async () => {
    const employeeId = 'employee-1';
    const result = await service.getMyAssigned(employeeId);

    expect(prisma.task.findMany).toHaveBeenCalledWith({
      where: { assignedTo: employeeId },
      orderBy: { createdAt: 'desc' },
      include: {
        assignedToUser: { select: { id: true, email: true, name: true } },
        createdByUser: { select: { id: true, email: true, name: true } },
        tracker: { select: { id: true, authorId: true, date: true, status: true } },
      },
    });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('task-1');
    expect(result[0].assignedToUserId).toBe('employee-1');
  });
});
