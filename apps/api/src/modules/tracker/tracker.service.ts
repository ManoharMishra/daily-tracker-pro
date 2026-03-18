import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { AI_ANALYSIS_QUEUE, NOTIFICATION_QUEUE } from '../../queues/queues.module';
import { CreateTrackerDto } from './dto';
import { TrackerVisibility } from '@prisma/client';
import { RuleEngineService } from '../rule-engine/rule-engine.service';

export interface FindTrackersFilters {
  from?: string;
  to?: string;
  date?: string;
  limit?: number;
  authorId?: string;
}

@Injectable()
export class TrackerService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(AI_ANALYSIS_QUEUE)
    private readonly aiQueue: Queue,
    @InjectQueue(NOTIFICATION_QUEUE)
    private readonly notificationQueue: Queue,
    private readonly rules: RuleEngineService,
  ) {}

  private async buildStructuredContentFromAnswers(dto: CreateTrackerDto): Promise<string | null> {
    const answers = dto.answers ?? [];
    const cleaned = answers
      .map((a) => ({ questionId: String(a.questionId), answer: String(a.answer ?? '').trim() }))
      .filter((a) => a.questionId && a.answer);
    if (cleaned.length === 0) return null;

    const questions = await this.prisma.aiQuestion.findMany({ orderBy: { order: 'asc' } });
    const byId = new Map(questions.map((q) => [q.id, q]));

    const ordered = cleaned
      .map((a) => ({
        ...a,
        order: byId.get(a.questionId)?.order ?? 9999,
        questionType: (byId.get(a.questionId)?.type as any) ?? null,
        questionText: byId.get(a.questionId)?.question ?? null,
      }))
      .sort((a, b) => a.order - b.order);

    const content = this.rules.generateTrackerContent(ordered as any);
    return content || null;
  }

  async createTracker(userId: string, dto: CreateTrackerDto) {
    const visibility =
      (dto.visibility as TrackerVisibility | undefined) ?? TrackerVisibility.MANAGER;
    const occurredAtIso = dto.date ?? new Date().toISOString();
    const occurredAt = new Date(occurredAtIso);
    if (Number.isNaN(occurredAt.getTime())) {
      throw new BadRequestException('date must be a valid ISO datetime');
    }

    // Validation: if answers are provided, they must be non-empty and well-formed.
    if (dto.answers) {
      if (!Array.isArray(dto.answers) || dto.answers.length === 0) {
        throw new BadRequestException('answers must be a non-empty array');
      }
      const invalid = dto.answers.find(
        (a) => !a || !String(a.questionId ?? '').trim() || !String(a.answer ?? '').trim(),
      );
      if (invalid) {
        throw new BadRequestException('Each answer must include questionId and non-empty answer');
      }
    }

    const structured = await this.buildStructuredContentFromAnswers(dto);
    const content = structured ?? String(dto.content ?? '').trim();
    if (!content) {
      throw new BadRequestException('Tracker content is required');
    }

    const metrics = this.rules.extractMetrics(
      (dto.answers ?? []).map((a) => ({ questionId: String(a.questionId), answer: String(a.answer ?? '') })),
      content,
    );

    let createdNew = false;
    const tracker = await this.prisma.$transaction(async (tx) => {
      // Idempotency: if this exact submission was already processed, return the same tracker.
      const submissionId = String(dto.clientSubmissionId ?? '').trim();
      if (submissionId) {
        const existing = await tx.dailyTracker.findUnique({
          where: { clientSubmissionId: submissionId },
          select: { id: true, status: true },
        });
        if (existing) {
          const withMgr = await tx.user.findUnique({
            where: { id: userId },
            select: { manager: { select: { name: true, email: true } } },
          });
          const mgr = (withMgr as any)?.manager;
          const managerLabel = mgr?.name ?? mgr?.email ?? null;
          return { ...existing, managerLabel } as any;
        }
      }

      const created = await tx.dailyTracker.create({
        data: {
          authorId: userId,
          clientSubmissionId: String(dto.clientSubmissionId ?? '').trim() || null,
          content,
          visibility,
          date: occurredAt,
          hasBlocker: metrics.hasBlocker,
          productivityScore: metrics.productivityScore as any,
          timeSpent: metrics.timeSpent ?? null,
        },
      }).catch(async (e: any) => {
        // If another request created this submission first (unique clientSubmissionId), reuse it.
        if (String(e?.code) !== 'P2002') throw e;
        const submissionId = String(dto.clientSubmissionId ?? '').trim();
        if (!submissionId) throw e;

        const existing = await tx.dailyTracker.findUnique({
          where: { clientSubmissionId: submissionId },
          select: { id: true, status: true },
        });
        if (!existing) throw e;

        const withMgr = await tx.user.findUnique({
          where: { id: userId },
          select: { manager: { select: { name: true, email: true } } },
        });
        const mgr = (withMgr as any)?.manager;
        const managerLabel = mgr?.name ?? mgr?.email ?? null;

        return { ...existing, managerLabel } as any;
      });
      createdNew = true;

      if (dto.answers && dto.answers.length > 0) {
        const answersToSave = dto.answers
          .map((a) => ({
            questionId: String(a.questionId),
            answer: String(a.answer ?? '').trim(),
          }))
          .filter((a) => a.questionId && a.answer);
        if (answersToSave.length > 0) {
          await tx.trackerAnswer.createMany({
            data: answersToSave.map((a) => ({
              trackerId: created.id,
              questionId: a.questionId,
              answer: a.answer,
            })),
            skipDuplicates: true,
          });
        }
      }

      if (dto.sharedWithUserIds && dto.sharedWithUserIds.length > 0) {
        // Always include manager share + any custom shares (employee cannot remove manager visibility)
        const author = await tx.user.findUnique({
          where: { id: userId },
          select: { managerId: true },
        });
        const targets = new Set<string>();
        for (const id of dto.sharedWithUserIds) {
          if (id && id !== userId) targets.add(id);
        }
        if (author?.managerId && author.managerId !== userId) {
          targets.add(author.managerId);
        }
        const shareData = Array.from(targets).map((id) => ({ trackerId: created.id, userId: id }));
        if (shareData.length > 0) {
          await tx.trackerShare.createMany({
            data: shareData,
            skipDuplicates: true,
          });
        }
      } else {
        // Default: share with manager (cannot be disabled)
        const author = await tx.user.findUnique({
          where: { id: userId },
          select: { managerId: true },
        });
        if (author?.managerId && author.managerId !== userId) {
          await tx.trackerShare.createMany({
            data: [{ trackerId: created.id, userId: author.managerId }],
            skipDuplicates: true,
          });
        }
      }

      return created;
    });

    if (createdNew) {
      await this.aiQueue.add('analyze-tracker', {
        trackerId: tracker.id,
        content: (tracker as any).content,
      });
      await this.notificationQueue.add('notify', {
        type: 'TRACKER_CREATED',
        userId: (tracker as any).authorId,
        trackerId: tracker.id,
      });

      // Generate alerts immediately after tracker creation (rule-based, proactive)
      await this.rules.detectAlerts(userId);
    }

    return {
      id: tracker.id,
      status: (tracker as any).status,
      alreadySubmitted: !createdNew,
    };
  }

  async getMyTrackers(userId: string, filters: FindTrackersFilters = {}) {
    const where: any = { authorId: userId };
    this.applyDateFilters(where, filters);
    const limit = Math.min(filters.limit ?? 20, 50);
    return this.prisma.dailyTracker.findMany({
      where,
      orderBy: { date: 'desc' },
      take: limit,
      include: {
        author: { select: { id: true, email: true, name: true } },
      },
    });
  }

  /**
   * Returns true if the user may view the tracker: they authored it, it is shared with them,
   * or it belongs to a subordinate (author.managerId === userId).
   */
  async canViewTracker(userId: string, trackerId: string): Promise<boolean> {
    const tracker = await this.prisma.dailyTracker.findUnique({
      where: { id: trackerId },
      select: {
        authorId: true,
        author: { select: { managerId: true } },
        shares: { where: { userId }, select: { id: true } },
      },
    });
    if (!tracker) return false;
    if (tracker.authorId === userId) return true;
    if (tracker.author.managerId === userId) return true;
    if (tracker.shares.length > 0) return true;
    return false;
  }

  /**
   * Trackers shared with the current user: either via TrackerShare (shares.userId = currentUser)
   * or because the user is the author's manager (author.managerId = currentUser).
   */
  async getSharedWithMe(userId: string, filters: FindTrackersFilters = {}) {
    const me = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!me) return [];
    const where: any = {
      OR: [
        { author: { managerId: userId } },
        { shares: { some: { userId } } },
      ],
    };
    this.applyDateFilters(where, filters);
    const limit = Math.min(filters.limit ?? 20, 50);
    return this.prisma.dailyTracker.findMany({
      where,
      orderBy: { date: 'desc' },
      take: limit,
      include: {
        author: { select: { id: true, email: true, name: true } },
      },
    });
  }

  async getAllTrackers(filters: FindTrackersFilters = {}) {
    const where: any = {};
    if (filters.authorId) {
      where.authorId = filters.authorId;
    }
    this.applyDateFilters(where, filters);
    const limit = Math.min(filters.limit ?? 50, 200);
    return this.prisma.dailyTracker.findMany({
      where,
      orderBy: { date: 'desc' },
      take: limit,
      include: {
        author: { select: { id: true, email: true, name: true, role: true, managerId: true } },
      },
    });
  }

  async getTrackerWithReviews(trackerId: string, userId: string) {
    const canView = await this.canViewTracker(userId, trackerId);
    if (!canView) {
      const exists = await this.prisma.dailyTracker.findUnique({
        where: { id: trackerId },
        select: { id: true },
      });
      if (!exists) throw new NotFoundException('Tracker not found');
      throw new ForbiddenException('Not allowed to view this tracker');
    }
    return this.prisma.dailyTracker.findUnique({
      where: { id: trackerId },
      include: {
        author: { select: { id: true, email: true, name: true, managerId: true } },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: { user: { select: { id: true, email: true, name: true } } },
        },
        reviews: {
          orderBy: { createdAt: 'asc' },
          include: { reviewer: { select: { id: true, email: true, name: true } } },
        },
        shares: true,
        answers: {
          include: { question: { select: { id: true, question: true, order: true } } },
          orderBy: { question: { order: 'asc' } },
        },
        aiReport: true,
      },
    });
  }

  async addComment(trackerId: string, userId: string, body: string) {
    const canView = await this.canViewTracker(userId, trackerId);
    if (!canView) {
      const exists = await this.prisma.dailyTracker.findUnique({
        where: { id: trackerId },
        select: { id: true },
      });
      if (!exists) throw new NotFoundException('Tracker not found');
      throw new ForbiddenException('Not allowed to comment on this tracker');
    }
    const tracker = await this.prisma.dailyTracker.findUnique({
      where: { id: trackerId },
      include: {
        author: { select: { managerId: true } },
        shares: true,
      },
    });
    if (!tracker) throw new NotFoundException('Tracker not found');
    const isAuthor = tracker.authorId === userId;
    const isManagerOrShare =
      tracker.author.managerId === userId ||
      tracker.shares.some((s) => s.userId === userId);
    const canComment = !isAuthor && isManagerOrShare;
    if (!canComment) throw new ForbiddenException('Not allowed to comment on this tracker');
    return this.prisma.trackerComment.create({
      data: { trackerId, userId, comment: body },
      include: { user: { select: { id: true, email: true, name: true } } },
    });
  }

  private applyDateFilters(where: any, filters: FindTrackersFilters) {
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
  }
}
