import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { NOTIFICATION_QUEUE } from '../../queues/queues.module';

export interface ListSharedFilters {
  page: number;
  pageSize: number;
  from?: Date;
  to?: Date;
}

@Injectable()
export class TrackerReviewService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE)
    private readonly notificationQueue: Queue,
  ) {}

  async listTrackersSharedWithMe(userId: string, filters: ListSharedFilters) {
    const { page, pageSize, from, to } = filters;
    const where: any = {
      OR: [
        { author: { managerId: userId } },
        { shares: { some: { userId } } },
      ],
    };
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = from;
      if (to) where.date.lte = to;
    }

    const [items, total] = await Promise.all([
      this.prisma.dailyTracker.findMany({
        where,
        orderBy: { date: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          author: { select: { id: true, email: true, name: true } },
        },
      }),
      this.prisma.dailyTracker.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    };
  }

  async approve(trackerId: string, reviewerId: string, comment?: string) {
    await this.assertCanReview(trackerId, reviewerId);
    const tracker = await this.prisma.dailyTracker.findUnique({ where: { id: trackerId }, select: { authorId: true } });
    const review = await this.prisma.trackerReview.upsert({
      where: {
        trackerId_reviewerId: { trackerId, reviewerId },
      },
      create: {
        trackerId,
        reviewerId,
        status: 'APPROVED',
        comment,
      },
      update: {
        status: 'APPROVED',
        comment: comment ?? undefined,
      },
    });
    if (tracker) {
      await this.notificationQueue.add('notify', {
        type: 'REVIEW_UPDATED',
        userId: tracker.authorId,
        trackerId,
        status: 'APPROVED',
      });
    }
    return review;
  }

  async reject(trackerId: string, reviewerId: string, comment: string) {
    await this.assertCanReview(trackerId, reviewerId);
    const tracker = await this.prisma.dailyTracker.findUnique({ where: { id: trackerId }, select: { authorId: true } });
    const review = await this.prisma.trackerReview.upsert({
      where: {
        trackerId_reviewerId: { trackerId, reviewerId },
      },
      create: {
        trackerId,
        reviewerId,
        status: 'REJECTED',
        comment,
      },
      update: {
        status: 'REJECTED',
        comment,
      },
    });
    if (tracker) {
      await this.notificationQueue.add('notify', {
        type: 'REVIEW_UPDATED',
        userId: tracker.authorId,
        trackerId,
        status: 'REJECTED',
      });
    }
    return review;
  }

  async comment(trackerId: string, reviewerId: string, comment: string) {
    await this.assertCanReview(trackerId, reviewerId);
    return this.prisma.trackerReview.upsert({
      where: {
        trackerId_reviewerId: { trackerId, reviewerId },
      },
      create: {
        trackerId,
        reviewerId,
        status: 'PENDING',
        comment,
      },
      update: {
        comment,
      },
    });
  }

  private async assertCanReview(trackerId: string, reviewerId: string) {
    const tracker = await this.prisma.dailyTracker.findUnique({
      where: { id: trackerId },
      include: {
        author: { select: { managerId: true } },
        shares: true,
      },
    });
    if (!tracker) throw new NotFoundException('Tracker not found');
    const isSubordinate = tracker.author.managerId === reviewerId;
    const isExplicitShare = tracker.shares.some((s) => s.userId === reviewerId);
    if (!isSubordinate && !isExplicitShare) {
      throw new ForbiddenException('Not allowed to review this tracker');
    }
  }
}
