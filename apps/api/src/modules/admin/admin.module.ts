import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AuthModule } from '../auth/auth.module';
import { SystemControlController } from './system-control.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { AdminUsersController } from './admin-users.controller';
import { AdminRolesController } from './admin-roles.controller';
import { SystemPublicController } from './system-public.controller';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [
    AdminController,
    SystemControlController,
    SystemPublicController,
    AdminUsersController,
    AdminRolesController,
  ],
})
export class AdminModule {}
