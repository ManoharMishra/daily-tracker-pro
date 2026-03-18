import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';
import { AlertsService } from './alerts.service';

interface AuthRequest extends Request {
  user?: { userId?: string; role?: Role };
}

@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get('my')
  async my(@Req() req: AuthRequest) {
    const userId = req.user?.userId!;
    const data = await this.alertsService.listMyAlerts(userId);
    return { success: true, data };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.MANAGER, Role.ADMIN)
  @Get('team')
  async team(@Req() req: AuthRequest) {
    const userId = req.user?.userId!;
    const role = req.user?.role;
    const data = await this.alertsService.listTeamAlerts(userId, role);
    return { success: true, data };
  }
}

