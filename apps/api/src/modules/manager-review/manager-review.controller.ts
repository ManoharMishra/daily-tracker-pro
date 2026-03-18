import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ManagerReviewService } from './manager-review.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';
import { UserService } from '../user/user.service';

interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role?: Role;
  };
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.MANAGER, Role.ADMIN)
@Controller('manager')
export class ManagerReviewController {
  constructor(
    private readonly managerReviewService: ManagerReviewService,
    private readonly userService: UserService,
  ) {}

  /**
   * List recent submissions for manager review with pagination and optional date range.
   */
  @Get('submissions')
  listSubmissions(
    @Req() req: AuthRequest,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const managerId = req.user?.userId as string;
    const role = req.user?.role;
    return this.managerReviewService.listTeamSubmissions(managerId, role, {
      page: Number(page),
      pageSize: Number(pageSize),
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    });
  }

  @Get('hierarchy')
  async hierarchy(@Req() req: AuthRequest) {
    const managerId = req.user?.userId as string;
    const tree = await this.userService.buildHierarchyTree(managerId);
    return { tree };
  }

  @Get('submissions/:id')
  getSubmission(@Param('id') id: string) {
    return this.managerReviewService.getSubmissionWithReview(id);
  }

  @Post('submissions/:id/approve')
  approve(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body('comment') comment?: string,
  ) {
    const managerId = req.user?.userId as string;
    return this.managerReviewService.approve(id, managerId, comment);
  }

  @Post('submissions/:id/reject')
  reject(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body('comment') comment: string,
  ) {
    const managerId = req.user?.userId as string;
    return this.managerReviewService.reject(id, managerId, comment);
  }

  @Post('submissions/:id/comment')
  comment(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body('comment') comment: string,
  ) {
    const managerId = req.user?.userId as string;
    return this.managerReviewService.comment(id, managerId, comment);
  }
}