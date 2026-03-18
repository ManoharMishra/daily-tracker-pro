import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserService } from '../user/user.service';
import { Role } from '../../common/roles/role.enum';

interface ListFilters {
  page: number;
  pageSize: number;
  from?: Date;
  to?: Date;
}

@Injectable()
export class ManagerReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userService: UserService,
  ) {}

  async listTeamSubmissions(
    managerId: string,
    role: Role | undefined,
    filters: ListFilters,
  ) {
    const { page, pageSize, from, to } = filters;
    const where: any =
      role === Role.ADMIN
        ? {}
        : {
            OR: [
              { authorId: { in: await this.userService.getAllSubordinates(managerId) } },
              { shares: { some: { userId: managerId } } },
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
        include: { author: { select: { id: true, email: true, name: true } } },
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

  async getSubmissionWithReview(trackerId: string) {
    const tracker = await this.prisma.dailyTracker.findUnique({
      where: { id: trackerId },
      include: {
        author: true,
        aiReport: true,
      },
    });
    if (!tracker) {
      throw new NotFoundException('Tracker not found');
    }
    const reviews = await this.prisma.trackerReview.findMany({
      where: { trackerId },
      orderBy: { createdAt: 'asc' },
    });
    return { submission: tracker, reviews };
  }

  async approve(trackerId: string, managerId: string, comment?: string) {
    return this.prisma.trackerReview.upsert({
      where: { trackerId_reviewerId: { trackerId, reviewerId: managerId } },
      create: { trackerId, reviewerId: managerId, status: 'APPROVED', comment },
      update: { status: 'APPROVED', comment: comment ?? undefined },
    });
  }

  async reject(trackerId: string, managerId: string, comment: string) {
    return this.prisma.trackerReview.upsert({
      where: { trackerId_reviewerId: { trackerId, reviewerId: managerId } },
      create: { trackerId, reviewerId: managerId, status: 'REJECTED', comment },
      update: { status: 'REJECTED', comment },
    });
  }

  async comment(trackerId: string, managerId: string, comment: string) {
    return this.prisma.trackerReview.upsert({
      where: { trackerId_reviewerId: { trackerId, reviewerId: managerId } },
      create: { trackerId, reviewerId: managerId, status: 'PENDING', comment },
      update: { comment },
    });
  }
}
