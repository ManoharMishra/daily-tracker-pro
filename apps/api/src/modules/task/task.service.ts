import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { CreateTaskFromCommentDto } from './dto/create-task-from-comment.dto';
import { Role } from '../../common/roles/role.enum';
import { UserService } from '../user/user.service';

@Injectable()
export class TaskService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userService: UserService,
  ) {}

  async create(createdByUserId: string, dto: CreateTaskDto) {
    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        assignedTo: dto.assignedToUserId,
        createdBy: createdByUserId,
        trackerId: dto.trackerId ?? null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
      include: {
        assignedToUser: { select: { id: true, email: true, name: true } },
        createdByUser: { select: { id: true, email: true, name: true } },
        tracker: { select: { id: true, authorId: true, date: true, status: true } },
      },
    });
    return this.toResponse(task);
  }

  async createFromComment(createdByUserId: string, dto: CreateTaskFromCommentDto) {
    const title = dto.comment.trim().slice(0, 60) || 'Tracker follow-up';
    const task = await this.prisma.task.create({
      data: {
        title,
        description: dto.comment,
        assignedTo: dto.assignedTo,
        createdBy: createdByUserId,
        trackerId: dto.trackerId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
      include: {
        assignedToUser: { select: { id: true, email: true, name: true } },
        createdByUser: { select: { id: true, email: true, name: true } },
        tracker: { select: { id: true, authorId: true, date: true, status: true } },
      },
    });
    return this.toResponse(task);
  }

  async getMyAssigned(userId: string) {
    const tasks = await this.prisma.task.findMany({
      where: { assignedTo: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        assignedToUser: { select: { id: true, email: true, name: true } },
        createdByUser: { select: { id: true, email: true, name: true } },
        tracker: { select: { id: true, authorId: true, date: true, status: true } },
      },
    });
    return tasks.map((t) => this.toResponse(t));
  }

  async listTeamTasks(requesterId: string, role: Role | undefined) {
    if (role === Role.ADMIN) {
      const tasks = await this.prisma.task.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          assignedToUser: { select: { id: true, email: true, name: true, managerId: true } },
          createdByUser: { select: { id: true, email: true, name: true } },
          tracker: { select: { id: true, authorId: true, date: true, status: true } },
        },
      });
      return tasks.map((t) => this.toResponse(t as any));
    }

    const subs = await this.userService.getAllSubordinates(requesterId);
    const tasks = await this.prisma.task.findMany({
      where: {
        OR: [{ assignedTo: { in: subs } }, { createdBy: requesterId }],
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        assignedToUser: { select: { id: true, email: true, name: true, managerId: true } },
        createdByUser: { select: { id: true, email: true, name: true } },
        tracker: { select: { id: true, authorId: true, date: true, status: true } },
      },
    });
    return tasks.map((t) => this.toResponse(t as any));
  }

  async getById(requesterId: string, role: Role | undefined, id: string) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        assignedToUser: { select: { id: true, email: true, name: true, managerId: true } },
        createdByUser: { select: { id: true, email: true, name: true } },
        tracker: { select: { id: true, authorId: true, date: true, status: true } },
      },
    });
    if (!task) return null;

    if (role === Role.ADMIN) return this.toResponse(task as any);

    const isDirect = task.assignedTo === requesterId || task.createdBy === requesterId;
    if (isDirect) return this.toResponse(task as any);

    const subs = await this.userService.getAllSubordinates(requesterId);
    if (subs.includes(task.assignedTo)) return this.toResponse(task as any);

    return null;
  }

  async updateStatus(
    requesterId: string,
    role: Role | undefined,
    id: string,
    status: string,
  ) {
    const next = String(status ?? '').trim().toUpperCase();
    if (!next) throw new BadRequestException('status is required');

    const allowed = new Set(['OPEN', 'IN_PROGRESS', 'DONE', 'CLOSED']);
    if (!allowed.has(next)) throw new BadRequestException('Invalid status');

    const task = await this.prisma.task.findUnique({
      where: { id },
      select: { id: true, assignedTo: true, createdBy: true },
    });
    if (!task) throw new NotFoundException('Task not found');

    if (role !== Role.ADMIN) {
      const isAssignee = task.assignedTo === requesterId;
      const isCreator = task.createdBy === requesterId;
      const subs = await this.userService.getAllSubordinates(requesterId);
      const isManagerOfAssignee = subs.includes(task.assignedTo);
      const canSetAnyStatus = isCreator || isManagerOfAssignee;
      if (!canSetAnyStatus && !isAssignee) {
        throw new ForbiddenException('Not allowed');
      }
      if (isAssignee && !canSetAnyStatus) {
        const assigneeAllowed = new Set(['OPEN', 'IN_PROGRESS', 'DONE']);
        if (!assigneeAllowed.has(next)) {
          throw new ForbiddenException('Assignees may only set status to OPEN, IN_PROGRESS, or DONE');
        }
      }
    }

    const updated = await this.prisma.task.update({
      where: { id },
      data: { status: next },
      include: {
        assignedToUser: { select: { id: true, email: true, name: true } },
        createdByUser: { select: { id: true, email: true, name: true } },
        tracker: { select: { id: true, authorId: true, date: true, status: true } },
      },
    });
    return this.toResponse(updated as any);
  }

  private toResponse(task: {
    id: string;
    title: string;
    description: string | null;
    assignedTo: string;
    createdBy: string;
    trackerId?: string | null;
    dueDate: Date | null;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    assignedToUser: { id: string; email: string; name: string | null };
    createdByUser: { id: string; email: string; name: string | null };
    tracker?: { id: string; authorId: string; date: Date; status: any } | null;
  }) {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      assignedToUserId: task.assignedTo,
      assignedToUser: task.assignedToUser,
      createdByUserId: task.createdBy,
      createdByUser: task.createdByUser,
      trackerId: task.trackerId ?? null,
      tracker: task.tracker
        ? {
            id: task.tracker.id,
            authorId: task.tracker.authorId,
            date: task.tracker.date.toISOString(),
            status: task.tracker.status,
          }
        : null,
      dueDate: task.dueDate?.toISOString() ?? null,
      status: task.status,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    };
  }
}
