import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { Prisma, UserRole } from '@prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async createUser(
    @Body()
    body: {
      name: string;
      email: string;
      password: string;
      role: 'EMPLOYEE' | 'MANAGER' | 'ADMIN';
      departmentId?: string;
      managerId?: string;
    },
  ) {
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const role = body.role as UserRole | undefined;
    const departmentId = body.departmentId ? String(body.departmentId).trim() : null;
    const managerId = body.managerId ? String(body.managerId).trim() : null;

    if (!name) throw new BadRequestException('name is required');
    if (!email) throw new BadRequestException('email is required');
    if (!password || password.trim().length < 6) {
      throw new BadRequestException('password must be at least 6 characters');
    }
    if (!role || !['EMPLOYEE', 'MANAGER', 'ADMIN'].includes(String(role))) {
      throw new BadRequestException('role is invalid');
    }

    if (departmentId) {
      const dept = await this.prisma.department.findUnique({ where: { id: departmentId } });
      if (!dept) throw new BadRequestException('departmentId is invalid');
    }

    if (managerId) {
      const manager = await this.prisma.user.findUnique({
        where: { id: managerId },
        select: { id: true, role: true },
      });
      if (!manager) throw new BadRequestException('managerId is invalid');
      if (manager.role !== UserRole.MANAGER && manager.role !== UserRole.ADMIN) {
        throw new BadRequestException('manager must have role MANAGER or ADMIN');
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);

    try {
      return await this.prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          role,
          departmentId,
          managerId,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          departmentId: true,
          managerId: true,
          createdAt: true,
        },
      });
    } catch (e: any) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('email already exists');
      }
      throw e;
    }
  }

  @Patch(':id/reset-password')
  async resetPassword(@Param('id') id: string, @Body() body: { newPassword: string }) {
    const newPassword = String(body.newPassword ?? '').trim();
    if (newPassword.length < 6) {
      throw new BadRequestException('newPassword must be at least 6 characters');
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash },
      select: { id: true },
    });
    return { ok: true };
  }
}

