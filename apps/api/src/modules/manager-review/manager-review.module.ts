import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ManagerReviewService } from './manager-review.service';
import { ManagerReviewController } from './manager-review.controller';
import { UserModule } from '../user/user.module';

@Module({
  imports: [PrismaModule, UserModule],
  providers: [ManagerReviewService],
  controllers: [ManagerReviewController],
})
export class ManagerReviewModule {}