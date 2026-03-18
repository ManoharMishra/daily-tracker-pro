import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ContextBuilderService {
  constructor(private readonly prisma: PrismaService) {}

  async buildContextForUser(userId: string, contextType: 'self' | 'team' = 'self'): Promise<string> {
    if (contextType === 'self') {
      const trackers = await this.prisma.dailyTracker.findMany({
        where: { authorId: userId },
        orderBy: { date: 'desc' },
        take: 20,
      });
      return trackers
        .map(
          (t) =>
            `[${t.date.toISOString().slice(0, 10)}] ${t.content}`,
        )
        .join('\n');
    }

    return this.buildContextForUser(userId, 'self');
  }
}
