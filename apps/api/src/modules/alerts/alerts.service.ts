import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserService } from '../user/user.service';
import { Role } from '../../common/roles/role.enum';

@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userService: UserService,
  ) {}

  async listMyAlerts(userId: string) {
    return this.prisma.alert.findMany({
      where: { userId, resolved: false },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async listTeamAlerts(requesterId: string, role: Role | undefined) {
    const ids =
      role === Role.ADMIN ? null : await this.userService.getAllSubordinates(requesterId);

    const alerts = await this.prisma.alert.findMany({
      where: {
        resolved: false,
        ...(ids ? { userId: { in: ids } } : {}),
      },
      orderBy: [{ userId: 'asc' }, { createdAt: 'desc' }],
      take: 200,
    });

    const byUser: Record<string, typeof alerts> = {};
    for (const a of alerts) {
      (byUser[a.userId] ||= []).push(a);
    }

    return { byUser, alerts };
  }
}

