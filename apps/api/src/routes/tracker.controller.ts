import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { TrackerService } from '../modules/tracker/tracker.service';
import { CreateTrackerDto } from '../modules/tracker/dto';
import { JwtAuthGuard } from '../modules/auth/guards/jwt.guard';
import { RolesGuard } from '../common/roles/roles.guard';
import { Roles } from '../common/roles/roles.decorator';
import { Role } from '../common/roles/role.enum';

interface AuthRequest extends Request {
  user?: { userId: string; email: string; role?: Role };
}

/**
 * Tracker routes. All endpoints use TrackerService.
 * POST /tracker/create, GET /tracker/my, GET /tracker/shared-with-me,
 * POST /tracker/comment, GET /tracker/:id
 */
@Controller('tracker')
export class TrackerController {
  constructor(private readonly trackerService: TrackerService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Post('create')
  create(@Req() req: AuthRequest, @Body() dto: CreateTrackerDto) {
    const userId = req.user?.userId as string;
    return this.trackerService.createTracker(userId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get('my')
  getMy(
    @Req() req: AuthRequest,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('date') date?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user?.userId as string;
    return this.trackerService.getMyTrackers(userId, {
      from,
      to,
      date,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get('shared-with-me')
  getSharedWithMe(
    @Req() req: AuthRequest,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('date') date?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user?.userId as string;
    return this.trackerService.getSharedWithMe(userId, {
      from,
      to,
      date,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('all')
  getAll(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('date') date?: string,
    @Query('limit') limit?: string,
    @Query('authorId') authorId?: string,
  ) {
    return this.trackerService.getAllTrackers({
      from,
      to,
      date,
      authorId,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Get(':id')
  async getOne(@Req() req: AuthRequest, @Param('id') id: string) {
    const userId = req.user?.userId as string;
    const tracker = await this.trackerService.getTrackerWithReviews(id, userId);
    const answers =
      tracker?.answers?.map((a: any) => ({
        questionId: a.questionId,
        question: a.question?.question ?? null,
        order: a.question?.order ?? null,
        answer: a.answer,
      })) ?? [];
    return { tracker, answers };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Post('comment')
  comment(
    @Req() req: AuthRequest,
    @Body('trackerId') trackerId: string,
    @Body('comment') comment: string,
  ) {
    const userId = req.user?.userId as string;
    return this.trackerService.addComment(trackerId, userId, comment);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  @Post(':id/comment')
  commentById(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body('comment') comment: string,
  ) {
    const userId = req.user?.userId as string;
    return this.trackerService.addComment(id, userId, comment);
  }
}
