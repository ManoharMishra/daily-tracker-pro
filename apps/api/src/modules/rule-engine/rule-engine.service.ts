import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export type AiQuestionType = 'TEXT' | 'BLOCKER' | 'NUMBER' | 'NEXT';
export type ProductivityLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export type TrackerAnswerInput = {
  questionId: string;
  answer: string;
  questionType?: AiQuestionType | null;
  questionText?: string | null;
};

export type StructuredAnswers = {
  completed?: string;
  blockers?: string;
  time?: number;
  next?: string;
  other?: Array<{ question?: string; answer: string }>;
};

export type ExtractedMetrics = {
  hasBlocker: boolean;
  productivityScore: ProductivityLevel;
  timeSpent?: number;
  blockerItems: string[];
};

export interface RuleEngineAnalysis {
  summary: string;
  productivity: 'HIGH' | 'MEDIUM' | 'LOW';
  blockers: string[];
  generatedTasks: Array<{ title: string; description?: string }>;
  metrics: ExtractedMetrics;
  rawJson: any;
}

@Injectable()
export class RuleEngineService {
  constructor(private readonly prisma: PrismaService) {}

  mapAnswersToKeys(answers: TrackerAnswerInput[]): StructuredAnswers {
    const cleaned = (answers ?? [])
      .map((a) => ({
        questionId: String(a.questionId ?? '').trim(),
        answer: String(a.answer ?? '').trim(),
        questionType: (a.questionType ?? undefined) as AiQuestionType | undefined,
        questionText: a.questionText ?? undefined,
      }))
      .filter((a) => a.questionId && a.answer);

    if (cleaned.length === 0) return {};

    const out: StructuredAnswers = { other: [] };

    for (const a of cleaned) {
      switch (a.questionType) {
        case 'BLOCKER':
          out.blockers = out.blockers ? `${out.blockers}\n${a.answer}` : a.answer;
          break;
        case 'NEXT':
          out.next = out.next ? `${out.next}\n${a.answer}` : a.answer;
          break;
        case 'NUMBER': {
          const n = this.parseNumber(a.answer);
          if (n != null) out.time = n;
          else out.other?.push({ question: a.questionText, answer: a.answer });
          break;
        }
        case 'TEXT':
        default:
          if (!out.completed) out.completed = a.answer;
          else out.other?.push({ question: a.questionText, answer: a.answer });
          break;
      }
    }

    if (out.other && out.other.length === 0) delete out.other;
    return out;
  }

  generateTrackerContent(answers: TrackerAnswerInput[]): string {
    const s = this.mapAnswersToKeys(answers);
    const lines: string[] = [];
    if (s.completed) lines.push(`Completed: ${s.completed}`);
    if (s.blockers) lines.push(`Blockers: ${s.blockers}`);
    if (s.time != null) lines.push(`Time: ${s.time}`);
    if (s.next) lines.push(`Next: ${s.next}`);

    if (s.other && s.other.length > 0) {
      lines.push('');
      for (const o of s.other) {
        lines.push(`${o.question ?? 'Other'}: ${o.answer}`);
      }
    }

    return lines.join('\n').trim();
  }

  detectBlockers(text: string): string[] {
    const t = String(text ?? '').trim();
    if (!t) return [];

    const keywords = [
      'block',
      'blocked',
      'blocker',
      'stuck',
      'issue',
      'problem',
      'bug',
      'error',
      'failed',
      'waiting',
      'delay',
      'dependency',
      'approval',
      'pending',
    ];

    const parts = t
      .split(/\n|[.!?]\s+/g)
      .map((p) => p.trim())
      .filter(Boolean);

    const matches: string[] = [];
    for (const p of parts) {
      const low = p.toLowerCase();
      if (keywords.some((k) => low.includes(k))) matches.push(p);
    }
    return Array.from(new Set(matches)).slice(0, 10);
  }

  calculateProductivity(answers: TrackerAnswerInput[]): 'HIGH' | 'MEDIUM' | 'LOW' {
    const s = this.mapAnswersToKeys(answers);
    const blockerText = s.blockers ?? '';
    if (this.detectBlockers(blockerText).length > 0) return 'LOW';
    if (String(s.completed ?? '').trim() || String(s.next ?? '').trim()) return 'HIGH';
    return 'MEDIUM';
  }

  generateTasks(answers: TrackerAnswerInput[]): Array<{ title: string; description?: string }> {
    const s = this.mapAnswersToKeys(answers);
    const blockerText = String(s.blockers ?? '').trim();
    const nextPlanText = String(s.next ?? '').trim();

    const tasks: Array<{ title: string; description?: string }> = [];
    const blockerLines = blockerText ? this.detectBlockers(blockerText) : [];
    if (blockerLines.length > 0) {
      tasks.push({
        title: 'Resolve blockers',
        description: blockerLines.join('\n'),
      });
    }

    if (nextPlanText) {
      tasks.push({
        title: 'Next plan',
        description: nextPlanText,
      });
    }

    return tasks;
  }

  extractMetrics(answers: TrackerAnswerInput[], fallbackText: string): ExtractedMetrics {
    const content = this.generateTrackerContent(answers) || String(fallbackText ?? '').trim();
    const s = this.mapAnswersToKeys(answers);
    const blockerItems = this.detectBlockers(String(s.blockers ?? content));
    const hasBlocker = blockerItems.length > 0;

    // Requested rules:
    // - no blocker → HIGH
    // - blocker → LOW
    // - default → MEDIUM
    const productivityScore: ProductivityLevel = hasBlocker ? 'LOW' : content ? 'HIGH' : 'MEDIUM';

    return {
      hasBlocker,
      productivityScore,
      timeSpent: s.time,
      blockerItems,
    };
  }

  analyzeTracker(answers: TrackerAnswerInput[], fallbackText: string): RuleEngineAnalysis {
    const content = this.generateTrackerContent(answers) || String(fallbackText ?? '').trim();
    const metrics = this.extractMetrics(answers, fallbackText);
    const productivity = metrics.productivityScore;
    const generatedTasks = this.generateTasks(answers);

    const summary = content
      ? content.length > 220
        ? `${content.slice(0, 220).trim()}…`
        : content
      : 'No tracker content provided.';

    return {
      summary,
      productivity,
      blockers: metrics.blockerItems,
      generatedTasks,
      metrics,
      rawJson: {
        source: 'rules',
        blockerCount: metrics.blockerItems.length,
        taskCount: generatedTasks.length,
        timeSpent: metrics.timeSpent ?? null,
        productivityScore: metrics.productivityScore,
      },
    };
  }

  generateChatReply(message: string, context: string): string {
    const m = String(message ?? '').trim();
    const low = m.toLowerCase();

    // Basic intent rules.
    if (!m) return 'AI: Please type a message.';
    if (low.includes('help') || low.includes('how')) {
      return 'AI: Tell me what you are working on today and what is blocked. I can suggest next steps.';
    }
    if (low.includes('block') || low.includes('blocked') || low.includes('stuck')) {
      return 'AI: I noticed you mentioned a blocker. What exactly is blocking you (dependency, bug, approval), and what is the smallest next action you can take?';
    }
    if (low.includes('task') || low.includes('todo')) {
      return 'AI: If you share your “Next” plan and any blockers, I can turn them into clear tasks.';
    }
    if (low.includes('summary') || low.includes('summarize')) {
      const ctx = String(context ?? '').trim();
      if (!ctx) return 'AI: No recent tracker context found to summarize.';
      return `AI: Here is a quick summary of your recent work:\n${ctx.slice(0, 600)}`;
    }

    // Default response: reflect + prompt.
    return `AI: I read your message: "${m}". What outcome do you want today, and is anything blocked?`;
  }

  private parseNumber(s: string): number | null {
    const raw = String(s ?? '').trim();
    if (!raw) return null;
    const m = raw.toLowerCase().match(/(\d+(\.\d+)?)/);
    if (!m) return null;
    const n = Number(m[1]);
    if (!Number.isFinite(n)) return null;
    if (raw.includes('min')) return Math.round((n / 60) * 100) / 100;
    return n;
  }

  async detectAlerts(userId: string): Promise<Array<{ type: string; message: string }>> {
    const now = new Date();
    const last2Days = new Date(now);
    last2Days.setDate(now.getDate() - 2);

    const recent = await this.prisma.dailyTracker.findMany({
      where: { authorId: userId },
      orderBy: { date: 'desc' },
      take: 3,
      select: { id: true, date: true, hasBlocker: true, productivityScore: true },
    });

    const alerts: Array<{ type: string; message: string }> = [];

    // RULE 1: Repeated blockers (last 3 trackers all have blockers)
    if (recent.length === 3 && recent.every((t) => t.hasBlocker)) {
      alerts.push({ type: 'REPEATED_BLOCKERS', message: 'User facing repeated blockers' });
    }

    // RULE 2: Low productivity (LOW for 2+ days / trackers)
    const lowCount = recent.filter((t) => String(t.productivityScore) === 'LOW').length;
    if (lowCount >= 2) {
      alerts.push({ type: 'LOW_PRODUCTIVITY', message: 'Low productivity detected' });
    }

    // RULE 3: Inactive user (no tracker in last 2 days)
    const latest = recent[0];
    if (!latest || latest.date < last2Days) {
      alerts.push({ type: 'INACTIVE', message: 'User inactive' });
    }

    // Store new alerts (avoid duplicate unresolved alerts of same type)
    if (alerts.length > 0) {
      const existing = await this.prisma.alert.findMany({
        where: { userId, resolved: false, type: { in: alerts.map((a) => a.type) } },
        select: { type: true },
      });
      const existingTypes = new Set(existing.map((e) => e.type));
      const toCreate = alerts.filter((a) => !existingTypes.has(a.type));
      if (toCreate.length > 0) {
        await this.prisma.alert.createMany({
          data: toCreate.map((a) => ({ userId, type: a.type, message: a.message })),
        });
      }
    }

    return alerts;
  }
}

