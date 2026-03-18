import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role as AppRole } from '../../common/roles/role.enum';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AppRole.ADMIN)
@Controller('admin')
export class AdminRolesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('permissions')
  async listPermissions() {
    const perms = await this.prisma.permission.findMany({
      orderBy: { name: 'asc' },
    });
    return { success: true, data: perms };
  }

  @Get('roles')
  async listRoles() {
    const roles = await this.prisma.role.findMany({
      orderBy: { name: 'asc' },
      include: {
        mappings: {
          include: { permission: true },
        },
      },
    });
    return {
      success: true,
      data: roles.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        permissions: r.mappings.map((m) => m.permission),
      })),
    };
  }

  @Post('roles')
  async createRole(
    @Body()
    body: {
      name: string;
      slug?: string;
      permissionIds?: string[];
    },
  ) {
    const name = String(body.name ?? '').trim();
    const slug =
      String(body.slug ?? '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-') || name.toLowerCase().replace(/\s+/g, '-');
    const permissionIds = Array.isArray(body.permissionIds) ? body.permissionIds : [];

    if (!name) {
      throw new BadRequestException('name is required');
    }

    let role;
    try {
      role = await this.prisma.role.create({
        data: {
          name,
          slug,
        },
      });
    } catch (e: any) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Role name or slug already exists');
      }
      throw e;
    }

    if (permissionIds.length > 0) {
      await this.prisma.rolePermission.createMany({
        data: permissionIds.map((pid) => ({
          roleId: role.id,
          permissionId: pid,
        })),
        skipDuplicates: true,
      });
    }

    const withPerms = await this.prisma.role.findUnique({
      where: { id: role.id },
      include: { mappings: { include: { permission: true } } },
    });

    return {
      success: true,
      data: {
        id: withPerms!.id,
        name: withPerms!.name,
        slug: withPerms!.slug,
        permissions: withPerms!.mappings.map((m) => m.permission),
      },
    };
  }

  @Patch('roles/:id/permissions')
  async updateRolePermissions(
    @Param('id') id: string,
    @Body() body: { permissionIds: string[] },
  ) {
    const permissionIds = Array.isArray(body.permissionIds) ? body.permissionIds : [];

    await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });

    if (permissionIds.length > 0) {
      await this.prisma.rolePermission.createMany({
        data: permissionIds.map((pid) => ({
          roleId: id,
          permissionId: pid,
        })),
        skipDuplicates: true,
      });
    }

    const withPerms = await this.prisma.role.findUnique({
      where: { id },
      include: { mappings: { include: { permission: true } } },
    });

    if (!withPerms) {
      return { success: false, data: null };
    }

    return {
      success: true,
      data: {
        id: withPerms.id,
        name: withPerms.name,
        slug: withPerms.slug,
        permissions: withPerms.mappings.map((m) => m.permission),
      },
    };
  }
}

