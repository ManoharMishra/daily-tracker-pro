import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';
import { TaskService } from './task.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { CreateTaskFromCommentDto } from './dto/create-task-from-comment.dto';

interface AuthRequest extends Request {
  user?: { userId: string; email: string; role?: Role };
}

@Controller('tasks')
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.MANAGER, Role.ADMIN)
  @Post('create')
  @HttpCode(HttpStatus.CREATED)
  create(@Req() req: AuthRequest, @Body() dto: CreateTaskDto) {
    const createdByUserId = req.user?.userId as string;
    // Temporary debug logs (remove once stable)
    // eslint-disable-next-line no-console
    console.log('[tasks/create] payload', { createdByUserId, ...dto });
    return this.taskService.create(createdByUserId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.MANAGER, Role.ADMIN)
  @Post('from-comment')
  @HttpCode(HttpStatus.CREATED)
  fromComment(@Req() req: AuthRequest, @Body() dto: CreateTaskFromCommentDto) {
    const createdByUserId = req.user?.userId as string;
    return this.taskService.createFromComment(createdByUserId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get('my')
  getMy(@Req() req: AuthRequest) {
    const userId = req.user?.userId as string;
    // Temporary debug logs (remove once stable)
    // eslint-disable-next-line no-console
    console.log('[tasks/my] userId', userId);
    return this.taskService.getMyAssigned(userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.MANAGER, Role.ADMIN)
  @Get('team')
  getTeam(@Req() req: AuthRequest) {
    const userId = req.user?.userId as string;
    const role = req.user?.role;
    return this.taskService.listTeamTasks(userId, role);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get(':id')
  getById(@Req() req: AuthRequest, @Param('id') id: string) {
    const userId = req.user?.userId as string;
    const role = req.user?.role;
    return this.taskService.getById(userId, role, id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.MANAGER, Role.ADMIN)
  @Patch(':id/status')
  updateStatus(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body() body: { status?: string },
  ) {
    const userId = req.user?.userId as string;
    const role = req.user?.role;
    return this.taskService.updateStatus(userId, role, id, body?.status ?? '');
  }
}
