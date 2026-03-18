import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { NOTIFICATION_QUEUE } from '../../queues/queues.module';
import { RuleEngineService } from '../rule-engine/rule-engine.service';

interface AiAnalysisResult {
  summary: string;
  productivity: string;
  tasksCompleted: string[];
  blockers: string[];
  rawJson?: any;
}

@Injectable()
export class AiAnalysisService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(NOTIFICATION_QUEUE)
    private readonly notificationQueue: Queue,
    private readonly rules: RuleEngineService,
  ) {}

  async analyzeTracker(trackerId: string, contentFromJob?: string): Promise<void> {
    const tracker = await this.prisma.dailyTracker.findUnique({
      where: { id: trackerId },
      select: { id: true, content: true, authorId: true },
    });

    if (!tracker) {
      return;
    }

    const text = contentFromJob ?? tracker.content ?? '';

    if (!text.trim()) {
      await this.prisma.dailyTracker.update({
        where: { id: trackerId },
        data: { status: 'FAILED' },
      });
      return;
    }

    const answers = await this.prisma.trackerAnswer.findMany({
      where: { trackerId },
      select: { questionId: true, answer: true, question: { select: { type: true, question: true, order: true } } },
      orderBy: { question: { order: 'asc' } },
    });

    const analysis = this.rules.analyzeTracker(
      answers.map((a) => ({
        questionId: a.questionId,
        answer: a.answer,
        questionType: (a.question?.type as any) ?? null,
        questionText: a.question?.question ?? null,
      })),
      text,
    );
    const result: AiAnalysisResult = {
      summary: analysis.summary,
      productivity: analysis.productivity,
      tasksCompleted: [],
      blockers: analysis.blockers,
      rawJson: analysis.rawJson,
    };

    await this.prisma.aiReport.upsert({
      where: { trackerId },
      create: {
        trackerId,
        summary: result.summary,
        productivity: result.productivity,
        tasksCompleted: result.tasksCompleted,
        blockers: result.blockers,
        rawJson: result.rawJson as any,
      },
      update: {
        summary: result.summary,
        productivity: result.productivity,
        tasksCompleted: result.tasksCompleted,
        blockers: result.blockers,
        rawJson: result.rawJson as any,
      },
    });

    await this.prisma.dailyTracker.update({
      where: { id: trackerId },
      data: {
        hasBlocker: analysis.metrics.hasBlocker,
        productivityScore: analysis.metrics.productivityScore as any,
        timeSpent: analysis.metrics.timeSpent ?? null,
      },
    });

    // Rule-based task generation (predictable, no external AI cost)
    // Rules:
    // - if blocker exists → create task
    // - if next plan exists → create task
    if (analysis.generatedTasks.length > 0) {
      const titles = analysis.generatedTasks.map((t) => t.title);
      const existing = await this.prisma.task.findMany({
        where: {
          trackerId,
          assignedTo: tracker.authorId,
          createdBy: tracker.authorId,
          title: { in: titles },
        },
        select: { title: true },
      });
      const existingTitles = new Set(existing.map((t) => t.title));
      const toCreate = analysis.generatedTasks.filter((t) => !existingTitles.has(t.title));
      if (toCreate.length > 0) {
        await this.prisma.task.createMany({
          data: toCreate.map((t) => ({
            title: t.title,
            description: t.description,
            assignedTo: tracker.authorId,
            createdBy: tracker.authorId,
            trackerId,
            status: 'OPEN',
          })),
        });
      }
    }

    await this.prisma.dailyTracker.update({
      where: { id: trackerId },
      data: { status: 'PROCESSED' },
    });

    await this.notificationQueue.add('notify', {
      type: 'AI_ANALYSIS_COMPLETED',
      userId: tracker.authorId,
      trackerId,
    });
  }

  async getReportByTrackerId(trackerId: string) {
    return this.prisma.aiReport.findUnique({
      where: { trackerId },
    });
  }
}
