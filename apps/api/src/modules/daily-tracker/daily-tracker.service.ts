import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { AI_ANALYSIS_QUEUE } from '../../queues/queues.module';
import { CreateSubmissionDto } from './dto';
import { TrackerVisibility } from '@prisma/client';

export interface FindSubmissionsFilters {
  from?: string;
  to?: string;
  date?: string;
  limit?: number;
}

@Injectable()
export class DailyTrackerService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(AI_ANALYSIS_QUEUE)
    private readonly aiQueue: Queue,
  ) {}

  async findSubmissionsByUser(userId: string, filters: FindSubmissionsFilters = {}) {
    const where: any = { authorId: userId };
    if (filters.date) {
      const d = new Date(filters.date);
      const start = new Date(d);
      start.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);
      where.date = { gte: start, lte: end };
    } else if (filters.from || filters.to) {
      where.date = {};
      if (filters.from) where.date.gte = new Date(filters.from);
      if (filters.to) where.date.lte = new Date(filters.to);
    }
    const limit = Math.min(filters.limit ?? 10, 50);
    return this.prisma.dailyTracker.findMany({
      where,
      orderBy: { date: 'desc' },
      take: limit,
    });
  }

  async createSubmission(userId: string, dto: CreateSubmissionDto) {
    const tracker = await this.prisma.dailyTracker.create({
      data: {
        authorId: userId,
        content: (dto as any).text ?? (dto as any).content ?? '',
        visibility: TrackerVisibility.MANAGER,
        date: new Date((dto as any).date ?? new Date().toISOString().slice(0, 10)),
      },
    });

    await this.aiQueue.add('analyze-tracker', {
      trackerId: tracker.id,
      content: tracker.content,
    });

    return {
      id: tracker.id,
      status: tracker.status,
    };
  }
}
