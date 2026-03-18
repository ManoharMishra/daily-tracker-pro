import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bull';
import { TrackerService } from '../tracker.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateTrackerDto } from '../dto';
import { TrackerVisibility } from '@prisma/client';
import { AI_ANALYSIS_QUEUE, NOTIFICATION_QUEUE } from '../../../queues/queues.module';
import { RuleEngineService } from '../../rule-engine/rule-engine.service';

describe('TrackerService', () => {
  let service: TrackerService;
  let prisma: PrismaService;
  let txMock: any;

  beforeEach(async () => {
    txMock = {
      dailyTracker: { create: jest.fn(), findFirst: jest.fn().mockResolvedValue(null) },
      user: { findUnique: jest.fn() },
      trackerShare: { createMany: jest.fn(), upsert: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrackerService,
        {
          provide: RuleEngineService,
          useValue: {
            generateTrackerContent: jest.fn(() => ''),
            extractMetrics: jest.fn(() => ({
              hasBlocker: false,
              productivityScore: 'MEDIUM',
              timeSpent: null,
              blockerItems: [],
            })),
            detectAlerts: jest.fn(async () => []),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn((fn: (tx: any) => Promise<any>) => fn(txMock)),
            dailyTracker: { create: jest.fn() },
            user: { findUnique: jest.fn() },
            trackerShare: { createMany: jest.fn(), upsert: jest.fn() },
          },
        },
        { provide: getQueueToken(AI_ANALYSIS_QUEUE), useValue: { add: jest.fn() } },
        { provide: getQueueToken(NOTIFICATION_QUEUE), useValue: { add: jest.fn() } },
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $transaction: jest.fn((fn: (tx: any) => Promise<any>) => fn(txMock)),
      })
      .compile();

    service = module.get<TrackerService>(TrackerService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('createTracker', () => {
    it('creates tracker and TrackerShare rows for each sharedWithUserId (excluding author)', async () => {
      const authorId = 'author-1';
      const sharedWithUserIds = ['user-a', 'user-b', authorId, 'user-c'];
      const dto: CreateTrackerDto = {
        content: 'Done today',
        visibility: 'CUSTOM',
        sharedWithUserIds,
      };

      const createdTracker = {
        id: 'tracker-1',
        authorId,
        content: dto.content,
        visibility: TrackerVisibility.CUSTOM,
        status: 'PENDING_AI',
        date: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      txMock.dailyTracker.create.mockResolvedValue(createdTracker);
      txMock.trackerShare.createMany.mockResolvedValue({ count: 3 });

      const result = await service.createTracker(authorId, dto);

      expect(result).toEqual({ id: 'tracker-1', status: 'PENDING_AI', alreadySubmitted: false });
      expect(txMock.dailyTracker.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          authorId,
          content: dto.content,
          visibility: TrackerVisibility.CUSTOM,
        }),
      });
      expect(txMock.trackerShare.createMany).toHaveBeenCalledWith({
        data: [
          { trackerId: 'tracker-1', userId: 'user-a' },
          { trackerId: 'tracker-1', userId: 'user-b' },
          { trackerId: 'tracker-1', userId: 'user-c' },
        ],
        skipDuplicates: true,
      });
      // manager share is always attempted (cannot be disabled)
      expect(txMock.user.findUnique).toHaveBeenCalled();
    });

    it('creates tracker and single TrackerShare for manager when visibility is MANAGER and author has managerId', async () => {
      const authorId = 'author-1';
      const managerId = 'manager-1';
      const dto: CreateTrackerDto = {
        content: 'Daily update',
        visibility: 'MANAGER',
      };

      const createdTracker = {
        id: 'tracker-2',
        authorId,
        content: dto.content,
        visibility: TrackerVisibility.MANAGER,
        status: 'PENDING_AI',
        date: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      txMock.dailyTracker.create.mockResolvedValue(createdTracker);
      txMock.user.findUnique.mockResolvedValue({ managerId });
      txMock.trackerShare.createMany.mockResolvedValue({ count: 1 });

      const result = await service.createTracker(authorId, dto);

      expect(result).toEqual({ id: 'tracker-2', status: 'PENDING_AI', alreadySubmitted: false });
      expect(txMock.dailyTracker.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          authorId,
          visibility: TrackerVisibility.MANAGER,
        }),
      });
      expect(txMock.user.findUnique).toHaveBeenCalledWith({
        where: { id: authorId },
        select: { managerId: true },
      });
      expect(txMock.trackerShare.createMany).toHaveBeenCalledWith({
        data: [{ trackerId: 'tracker-2', userId: managerId }],
        skipDuplicates: true,
      });
    });

    it('does not create TrackerShare when visibility is MANAGER but author has no managerId', async () => {
      const authorId = 'author-1';
      const dto: CreateTrackerDto = { content: 'Update', visibility: 'MANAGER' };

      txMock.dailyTracker.create.mockResolvedValue({
        id: 'tracker-3',
        authorId,
        visibility: TrackerVisibility.MANAGER,
        status: 'PENDING_AI',
        date: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      txMock.user.findUnique.mockResolvedValue({ managerId: null });

      await service.createTracker(authorId, dto);

      expect(txMock.trackerShare.upsert).not.toHaveBeenCalled();
      expect(txMock.trackerShare.createMany).not.toHaveBeenCalled();
    });

    it('when sharedWithUserIds is empty, falls back to MANAGER share if visibility is MANAGER', async () => {
      const authorId = 'author-1';
      const dto: CreateTrackerDto = {
        content: 'Update',
        visibility: 'MANAGER',
        sharedWithUserIds: [],
      };

      txMock.dailyTracker.create.mockResolvedValue({
        id: 'tracker-4',
        authorId,
        visibility: TrackerVisibility.MANAGER,
        status: 'PENDING_AI',
        date: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      txMock.user.findUnique.mockResolvedValue({ managerId: 'mgr-1' });
      txMock.trackerShare.createMany.mockResolvedValue({ count: 1 });

      await service.createTracker(authorId, dto);

      expect(txMock.trackerShare.createMany).toHaveBeenCalledWith({
        data: [{ trackerId: 'tracker-4', userId: 'mgr-1' }],
        skipDuplicates: true,
      });
    });
  });
});
