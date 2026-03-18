import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { DepartmentController } from './department.controller';

@Module({
  imports: [PrismaModule],
  controllers: [DepartmentController],
})
export class DepartmentModule {}

