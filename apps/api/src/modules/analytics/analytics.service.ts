import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserService } from '../user/user.service';
import { Role } from '../../common/roles/role.enum';

export interface AnalyticsFilters {
  from?: Date;
  to?: Date;
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userService: UserService,
  ) {}

  async getMyAnalytics(userId: string, filters: AnalyticsFilters = {}) {
    const whereTracker: any = { authorId: userId };
    const whereReport: any = {};
    if (filters.from || filters.to) {
      const dateFilter: any = {};
      if (filters.from) dateFilter.gte = filters.from;
      if (filters.to) dateFilter.lte = filters.to;
      whereTracker.date = dateFilter;
      whereReport.createdAt = dateFilter;
    }
    const [trackers, reports, derived] = await Promise.all([
      this.prisma.dailyTracker.findMany({
        where: whereTracker,
        select: { id: true, date: true, status: true },
      }),
      this.prisma.aiReport.findMany({
        where: {
          tracker: { authorId: userId },
          ...(Object.keys(whereReport).length ? whereReport : {}),
        },
        select: { productivity: true, blockers: true },
      }),
      this.prisma.dailyTracker.findMany({
        where: whereTracker,
        select: { productivityScore: true, hasBlocker: true },
      }),
    ]);
    const derivedProd = this.avg(
      derived
        .map((t) => this.weightForProductivity(String(t.productivityScore)))
        .filter((x) => x != null) as number[],
    );
    const productivityScore =
      derivedProd != null
        ? derivedProd
        : this.computeProductivityScore(
            reports.map((r) => ({ productivity: r.productivity })),
          );
    const derivedBlockers = derived.reduce((acc, t) => acc + (t.hasBlocker ? 1 : 0), 0);
    const blockersCount =
      derivedBlockers > 0 ? derivedBlockers : reports.reduce((acc, r) => acc + (r.blockers ? r.blockers.length : 0), 0);
    return {
      submissionCount: trackers.length,
      productivityScore,
      blockersCount,
    };
  }

  async getTeamAnalytics(
    requesterId: string,
    role: Role | undefined,
    filters: AnalyticsFilters = {},
  ) {
    const whereTracker: any = {};
    const whereReport: any = {};
    const whereReview: any = {};

    if (role !== Role.ADMIN) {
      const subIds = await this.userService.getAllSubordinates(requesterId);
      whereTracker.authorId = { in: subIds };
      whereReport.tracker = { authorId: { in: subIds } };
    }

    if (filters.from || filters.to) {
      const dateFilter: any = {};
      if (filters.from) dateFilter.gte = filters.from;
      if (filters.to) dateFilter.lte = filters.to;
      whereTracker.date = dateFilter;
      whereReport.createdAt = dateFilter;
      whereReview.createdAt = dateFilter;
    }

    const [trackerCount, reports, derived, reviews] = await Promise.all([
      this.prisma.dailyTracker.count({ where: whereTracker }),
      this.prisma.aiReport.findMany({
        where: whereReport,
        select: { productivity: true, blockers: true },
      }),
      this.prisma.dailyTracker.findMany({
        where: whereTracker,
        select: { productivityScore: true, hasBlocker: true },
      }),
      this.prisma.trackerReview.findMany({
        where: whereReview,
        select: { status: true },
      }),
    ]);

    const derivedProd = this.avg(
      derived
        .map((t) => this.weightForProductivity(String(t.productivityScore)))
        .filter((x) => x != null) as number[],
    );
    const productivityScore =
      derivedProd != null ? derivedProd : this.computeProductivityScore(reports);
    const derivedBlockers = derived.reduce((acc, t) => acc + (t.hasBlocker ? 1 : 0), 0);
    const blockersCount =
      derivedBlockers > 0
        ? derivedBlockers
        : reports.reduce((acc, r) => acc + (r.blockers ? r.blockers.length : 0), 0);
    const approvalRate = this.computeApprovalRate(reviews);

    return {
      submissionCount: trackerCount,
      productivityScore,
      blockersCount,
      approvalRate,
    };
  }

  private computeProductivityScore(
    reports: { productivity: string }[],
  ): number | null {
    if (!reports.length) return null;
    const weights: Record<string, number> = {
      LOW: 1,
      MEDIUM: 2,
      HIGH: 3,
    };
    const total = reports.reduce((sum, r) => {
      const key = (r.productivity || '').toUpperCase();
      const w = weights[key] ?? 2;
      return sum + w;
    }, 0);
    return total / reports.length;
  }

  private computeApprovalRate(
    reviews: { status: string }[],
  ): number | null {
    const approved = reviews.filter(
      (r) => r.status === 'APPROVED',
    ).length;
    const rejected = reviews.filter(
      (r) => r.status === 'REJECTED',
    ).length;
    const total = approved + rejected;
    if (!total) return null;
    return approved / total;
  }

  private avg(nums: number[]): number | null {
    if (!nums.length) return null;
    return nums.reduce((a, b) => a + b, 0) / nums.length;
  }

  private weightForProductivity(p: string): number | null {
    const key = (p || '').toUpperCase();
    if (key === 'LOW') return 1;
    if (key === 'MEDIUM') return 2;
    if (key === 'HIGH') return 3;
    return null;
  }
}
