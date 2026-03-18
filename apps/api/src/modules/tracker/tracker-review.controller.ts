import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { TrackerService } from './tracker.service';
import { TrackerReviewService } from './tracker-review.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';

interface AuthRequest extends Request {
  user?: { userId: string; role?: Role };
}

/**
 * Tracker review module: list trackers shared with the current user (e.g. as manager or via custom share),
 * view, approve, reject, and comment. Comments are stored in TrackerComment.
 */
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.MANAGER, Role.ADMIN)
@Controller('tracker/review')
export class TrackerReviewController {
  constructor(
    private readonly trackerReviewService: TrackerReviewService,
    private readonly trackerService: TrackerService,
  ) {}

  @Get('list')
  listSharedWithMe(
    @Req() req: AuthRequest,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const userId = req.user?.userId as string;
    return this.trackerReviewService.listTrackersSharedWithMe(userId, {
      page: Number(page),
      pageSize: Number(pageSize),
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    });
  }

  @Get(':id')
  getOne(@Req() req: AuthRequest, @Param('id') id: string) {
    const userId = req.user?.userId as string;
    return this.trackerService.getTrackerWithReviews(id, userId);
  }

  @Post(':id/approve')
  approve(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body('comment') comment?: string,
  ) {
    const userId = req.user?.userId as string;
    return this.trackerReviewService.approve(id, userId, comment);
  }

  @Post(':id/reject')
  reject(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body('comment') comment: string,
  ) {
    const userId = req.user?.userId as string;
    return this.trackerReviewService.reject(id, userId, comment);
  }

  /** Add comment to tracker; stored in TrackerComment. */
  @Post(':id/comment')
  comment(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body('comment') comment: string,
  ) {
    const userId = req.user?.userId as string;
    return this.trackerService.addComment(id, userId, comment);
  }
}
