import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { DailyTrackerService } from './daily-tracker.service';
import { CreateSubmissionDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';

interface AuthRequest extends Request {
  user?: { userId: string; email: string; role?: Role };
}

@Controller('daily-tracker')
export class DailyTrackerController {
  constructor(private readonly dailyTrackerService: DailyTrackerService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get('submissions')
  getMySubmissions(
    @Req() req: AuthRequest,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('date') date?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user?.userId as string;
    return this.dailyTrackerService.findSubmissionsByUser(userId, {
      from,
      to,
      date,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Post('submissions')
  create(@Req() req: AuthRequest, @Body() dto: CreateSubmissionDto) {
    const userId = req.user?.userId as string;
    return this.dailyTrackerService.createSubmission(userId, dto);
  }
}