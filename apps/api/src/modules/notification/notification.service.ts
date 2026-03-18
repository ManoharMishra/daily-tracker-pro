import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationType } from '@prisma/client';

@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(
    userId: string,
    opts: { page: number; pageSize: number },
  ) {
    const { page, pageSize } = opts;
    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    };
  }

  async markAsRead(userId: string, id: string) {
    const notification = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { readAt: new Date() },
    });
    return { updated: notification.count };
  }

  async notifyTrackerCreated(userId: string, trackerId: string) {
    await this.createNotification(userId, 'TRACKER_CREATED', {
      title: 'Tracker submitted',
      body: 'Your daily tracker has been submitted.',
      metadata: { trackerId },
    });
  }

  async notifyAiAnalysisCompleted(userId: string, trackerId: string) {
    await this.createNotification(userId, 'AI_ANALYSIS_COMPLETED', {
      title: 'AI analysis ready',
      body: 'Your daily tracker analysis is complete.',
      metadata: { trackerId },
    });
  }

  async notifyReviewUpdated(
    userId: string,
    trackerId: string,
    status: 'APPROVED' | 'REJECTED',
  ) {
    await this.createNotification(userId, 'REVIEW_UPDATED', {
      title: `Tracker ${status.toLowerCase()}`,
      body: `Your tracker was ${status.toLowerCase()} by your manager.`,
      metadata: { trackerId, status },
    });
  }

  private async createNotification(
    userId: string,
    type: NotificationType,
    opts: { title: string; body: string; metadata?: any },
  ) {
    await this.prisma.notification.create({
      data: {
        userId,
        type,
        title: opts.title,
        body: opts.body,
        metadata: opts.metadata as any,
      },
    });
  }
}
