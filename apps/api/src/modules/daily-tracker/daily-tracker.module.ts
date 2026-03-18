import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { QueuesModule } from '../../queues/queues.module';
import { DailyTrackerService } from './daily-tracker.service';
import { DailyTrackerController } from './daily-tracker.controller';

@Module({
  imports: [PrismaModule, QueuesModule],
  providers: [DailyTrackerService],
  controllers: [DailyTrackerController],
})
export class DailyTrackerModule {}