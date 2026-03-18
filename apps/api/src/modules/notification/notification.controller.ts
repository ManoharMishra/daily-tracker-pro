import { Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';

interface AuthRequest extends Request {
  user?: { userId: string; email: string; role?: Role };
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  /**
   * List notifications for current user with pagination.
   */
  @Get()
  async list(
    @Req() req: AuthRequest,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
  ) {
    const userId = req.user?.userId as string;
    return this.notificationService.listForUser(userId, {
      page: Number(page),
      pageSize: Number(pageSize),
    });
  }

  /**
   * Mark a notification as read.
   */
  @Post(':id/read')
  async markRead(@Req() req: AuthRequest, @Param('id') id: string) {
    const userId = req.user?.userId as string;
    return this.notificationService.markAsRead(userId, id);
  }
}

