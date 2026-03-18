import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';

/**
 * Public (authenticated) read-only system endpoints.
 * Admin-only writes remain in SystemControlController.
 */
@Controller('system')
export class SystemPublicController {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get('tracker-questions')
  listTrackerQuestions() {
    return this.prisma.aiQuestion.findMany({ orderBy: { order: 'asc' } });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get('tracker-template')
  async getTrackerTemplate() {
    const rows = await this.prisma.trackerTemplate.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 1,
    });
    return rows[0] ?? null;
  }
}

