import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { QueuesModule } from '../../queues/queues.module';
import { TrackerService } from './tracker.service';
import { TrackerReviewService } from './tracker-review.service';
import { TrackerReviewController } from './tracker-review.controller';
import { RuleEngineModule } from '../rule-engine/rule-engine.module';

@Module({
  imports: [PrismaModule, QueuesModule, RuleEngineModule],
  providers: [TrackerService, TrackerReviewService],
  controllers: [TrackerReviewController],
  exports: [TrackerService, TrackerReviewService],
})
export class TrackerModule {}
