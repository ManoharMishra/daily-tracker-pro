import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { UserService } from './user.service';
import { Roles } from '../../common/roles/roles.decorator';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Role } from '../../common/roles/role.enum';
import { UserRole } from '@prisma/client';

interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role?: Role;
  };
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  listAll() {
    return this.userService.listAll();
  }

  @Get('team')
  @Roles(Role.MANAGER, Role.ADMIN)
  listTeam(@Req() req: AuthRequest) {
    const managerId = req.user?.userId as string;
    return this.userService.listTeamMembers(managerId);
  }

  @Get('me')
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  getMe(@Req() req: AuthRequest) {
    const userId = req.user?.userId;
    if (!userId) {
      // JwtAuthGuard should normally prevent this
      throw new Error('User not found in request');
    }
    return this.userService.getById(userId);
  }

  @Get(':id')
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  getById(@Param('id') id: string) {
    return this.userService.getById(id);
  }

  @Patch(':id')
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.ADMIN)
  updateById(
    @Param('id') id: string,
    @Req() req: AuthRequest,
    @Body()
    body: {
      name?: string | null;
      role?: UserRole;
      managerId?: string | null;
      departmentId?: string | null;
    },
  ) {
    const actorId = req.user?.userId as string | undefined;
    const actorRole = req.user?.role;

    // Admin may update name/role/managerId. Others may only update their own name.
    if (actorRole === Role.ADMIN) {
      return this.userService.updateById(id, {
        name: body.name,
        role: body.role,
        managerId: body.managerId,
        departmentId: body.departmentId,
      });
    }

    if (actorId !== id) {
      throw new ForbiddenException('Not allowed to update this user');
    }

    if (
      body.role !== undefined ||
      body.managerId !== undefined ||
      body.departmentId !== undefined
    ) {
      throw new ForbiddenException('Only admin may change role/manager');
    }

    return this.userService.updateById(id, { name: body.name });
  }
}