import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';
import { ThreadService } from './thread.service';

interface AuthRequest extends Request {
  user?: { userId?: string; role?: Role };
}

@Controller('thread')
export class ThreadController {
  constructor(private readonly threadService: ThreadService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get(':type/:id')
  async getThread(@Param('type') type: string, @Param('id') id: string, @Req() req: AuthRequest) {
    const userId = req.user?.userId!;
    const role = req.user?.role;
    const data = await this.threadService.getThread(type as any, id, userId, role);
    return { success: true, data };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Post(':type/:id')
  async postMessage(
    @Param('type') type: string,
    @Param('id') id: string,
    @Body() body: { content?: string },
    @Req() req: AuthRequest,
  ) {
    const userId = req.user?.userId!;
    const role = req.user?.role;
    const data = await this.threadService.postMessage(type as any, id, userId, role, body?.content ?? '');
    return { success: true, data };
  }
}

