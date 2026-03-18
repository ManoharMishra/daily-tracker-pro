import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ThreadEntityType, UserRole } from '@prisma/client';
import { TrackerService } from '../tracker/tracker.service';
import { UserService } from '../user/user.service';

type ThreadType = 'tracker' | 'task';

@Injectable()
export class ThreadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly trackerService: TrackerService,
    private readonly userService: UserService,
  ) {}

  private entityType(type: ThreadType): ThreadEntityType {
    if (type === 'tracker') return ThreadEntityType.TRACKER;
    if (type === 'task') return ThreadEntityType.TASK;
    throw new BadRequestException('Invalid thread type');
  }

  async getThread(type: ThreadType, entityId: string, viewerId: string, viewerRole?: string) {
    if (type === 'tracker') {
      const canView = await this.trackerService.canViewTracker(viewerId, entityId);
      if (!canView) throw new ForbiddenException('Not allowed to view this tracker');

      // Back-compat: include legacy TrackerComment rows + new ThreadMessage rows.
      const [legacy, modern] = await Promise.all([
        this.prisma.trackerComment.findMany({
          where: { trackerId: entityId },
          orderBy: { createdAt: 'asc' },
          include: { user: { select: { id: true, email: true, name: true } } },
        }),
        this.prisma.threadMessage.findMany({
          where: { entityType: ThreadEntityType.TRACKER, entityId },
          orderBy: { createdAt: 'asc' },
          include: { user: { select: { id: true, email: true, name: true } } },
        }),
      ]);

      const messages = [
        ...legacy.map((m) => ({
          user: m.user,
          content: m.comment,
          createdAt: m.createdAt,
        })),
        ...modern.map((m) => ({
          user: m.user,
          content: m.content,
          createdAt: m.createdAt,
        })),
      ].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      return { messages };
    }

    // task
    const task = await this.prisma.task.findUnique({
      where: { id: entityId },
      select: { id: true, assignedTo: true, createdBy: true, assignedToUser: { select: { managerId: true } } },
    });
    if (!task) throw new NotFoundException('Task not found');

    const isAdmin = String(viewerRole).toUpperCase() === UserRole.ADMIN;
    const isDirect = task.assignedTo === viewerId || task.createdBy === viewerId;
    let isManager = false;
    if (!isAdmin && !isDirect) {
      // allow manager to view subordinates' tasks
      const subs = await this.userService.getAllSubordinates(viewerId);
      isManager = subs.includes(task.assignedTo);
    }
    if (!isAdmin && !isDirect && !isManager) throw new ForbiddenException('Not allowed to view this task');

    const modern = await this.prisma.threadMessage.findMany({
      where: { entityType: ThreadEntityType.TASK, entityId },
      orderBy: { createdAt: 'asc' },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    return {
      messages: modern.map((m) => ({ user: m.user, content: m.content, createdAt: m.createdAt })),
    };
  }

  async postMessage(
    type: ThreadType,
    entityId: string,
    authorId: string,
    authorRole: string | undefined,
    content: string,
  ) {
    const body = String(content ?? '').trim();
    if (!body) throw new BadRequestException('content is required');

    // must be able to view to post
    await this.getThread(type, entityId, authorId, authorRole);

    // write thread message
    await this.prisma.threadMessage.create({
      data: {
        entityType: this.entityType(type),
        entityId,
        userId: authorId,
        content: body,
      },
    });

    // back-compat for tracker: also create legacy TrackerComment so existing UIs keep working
    if (type === 'tracker') {
      await this.prisma.trackerComment.create({
        data: { trackerId: entityId, userId: authorId, comment: body },
      });
    }

    return this.getThread(type, entityId, authorId, authorRole);
  }
}

