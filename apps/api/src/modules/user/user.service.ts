import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllSubordinates(managerId: string, visited = new Set<string>()): Promise<string[]> {
    if (!managerId) return [];
    if (visited.has(managerId)) return [];
    visited.add(managerId);

    const direct = await this.prisma.user.findMany({
      where: { managerId },
      select: { id: true },
    });

    let allIds = direct.map((u) => u.id);
    for (const u of direct) {
      const sub = await this.getAllSubordinates(u.id, visited);
      allIds = allIds.concat(sub);
    }

    // de-dupe while preserving order
    const seen = new Set<string>();
    return allIds.filter((id) => (seen.has(id) ? false : (seen.add(id), true)));
  }

  async buildHierarchyTree(managerId: string) {
    const subordinateIds = await this.getAllSubordinates(managerId);
    const ids = [managerId, ...subordinateIds];

    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        managerId: true,
        departmentId: true,
        department: { select: { id: true, name: true } },
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const [latestTrackers, reports, derived] = await Promise.all([
      this.prisma.dailyTracker.findMany({
        where: { authorId: { in: ids } },
        orderBy: [{ authorId: 'asc' }, { date: 'desc' }],
        distinct: ['authorId'],
        select: {
          id: true,
          authorId: true,
          date: true,
          status: true,
        },
      }),
      this.prisma.aiReport.findMany({
        where: { tracker: { authorId: { in: ids } } },
        select: { productivity: true, tracker: { select: { authorId: true } } },
      }),
      this.prisma.dailyTracker.findMany({
        where: { authorId: { in: ids } },
        orderBy: [{ authorId: 'asc' }, { date: 'desc' }],
        distinct: ['authorId'],
        select: { authorId: true, productivityScore: true, hasBlocker: true },
      }),
    ]);

    const latestByAuthor = new Map<string, (typeof latestTrackers)[number]>();
    for (const t of latestTrackers) latestByAuthor.set(t.authorId, t);

    const productivityByAuthor = new Map<string, number | null>();
    const weightFor = (p: string) => {
      const key = (p || '').toUpperCase();
      if (key === 'LOW') return 1;
      if (key === 'MEDIUM') return 2;
      if (key === 'HIGH') return 3;
      return null;
    };
    for (const d of derived) {
      productivityByAuthor.set(d.authorId, weightFor(String(d.productivityScore)));
    }
    // fallback to old aiReport weights if derived metrics aren't present yet
    if (productivityByAuthor.size === 0 && reports.length > 0) {
      const weights: Record<string, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };
      const prodAgg = new Map<string, { total: number; count: number }>();
      for (const r of reports) {
        const authorId = r.tracker.authorId;
        const key = (r.productivity || '').toUpperCase();
        const w = weights[key] ?? 2;
        const cur = prodAgg.get(authorId) ?? { total: 0, count: 0 };
        cur.total += w;
        cur.count += 1;
        prodAgg.set(authorId, cur);
      }
      for (const id of ids) {
        const agg = prodAgg.get(id);
        productivityByAuthor.set(id, agg ? agg.total / agg.count : null);
      }
    }

    const map = new Map<
      string,
      {
        id: string;
        email: string;
        name: string | null;
        role: any;
        managerId: string | null;
        departmentId: string | null;
        department: { id: string; name: string } | null;
        createdAt: Date;
        latestTracker: { id: string; date: Date; status: string } | null;
        productivityScore: number | null;
        children: any[];
      }
    >();

    for (const u of users) {
      const latest = latestByAuthor.get(u.id);
      map.set(u.id, {
        ...u,
        latestTracker: latest
          ? { id: latest.id, date: latest.date, status: latest.status }
          : null,
        productivityScore: productivityByAuthor.get(u.id) ?? null,
        children: [],
      });
    }

    const tree: any[] = [];
    for (const u of users) {
      const node = map.get(u.id);
      if (!node) continue;
      if (u.managerId && map.has(u.managerId)) {
        map.get(u.managerId)!.children.push(node);
      } else if (u.id === managerId) {
        tree.push(node);
      }
    }

    return tree;
  }

  async listAll() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        managerId: true,
        departmentId: true,
        department: { select: { id: true, name: true } },
      },
    });
  }

  async listTeamMembers(managerId: string) {
    const ids = await this.getAllSubordinates(managerId);
    if (ids.length === 0) return [];
    return this.prisma.user.findMany({
      where: { id: { in: ids } },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        managerId: true,
        departmentId: true,
        department: { select: { id: true, name: true } },
      },
    });
  }

  async getById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        managerId: true,
        departmentId: true,
        department: { select: { id: true, name: true } },
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateById(
    id: string,
    data: {
      name?: string | null;
      role?: UserRole;
      managerId?: string | null;
      departmentId?: string | null;
    },
  ) {
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        name: data.name ?? undefined,
        role: data.role ?? undefined,
        managerId: data.managerId ?? undefined,
        departmentId: data.departmentId ?? undefined,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        managerId: true,
        departmentId: true,
        department: { select: { id: true, name: true } },
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }
}