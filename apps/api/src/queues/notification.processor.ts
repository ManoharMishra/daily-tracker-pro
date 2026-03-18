import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bullmq';
import { NOTIFICATION_QUEUE } from './queues.module';
import { NotificationService } from '../modules/notification/notification.service';

type NotificationJob =
  | { type: 'TRACKER_CREATED'; userId: string; trackerId: string }
  | { type: 'AI_ANALYSIS_COMPLETED'; userId: string; trackerId: string }
  | {
      type: 'REVIEW_UPDATED';
      userId: string;
      trackerId: string;
      status: 'APPROVED' | 'REJECTED';
    };

@Processor(NOTIFICATION_QUEUE)
export class NotificationProcessor {
  constructor(private readonly notificationService: NotificationService) {}

  @Process('notify')
  async handle(job: Job<NotificationJob>) {
    const data = job.data;
    if (data.type === 'TRACKER_CREATED') {
      await this.notificationService.notifyTrackerCreated(
        data.userId,
        data.trackerId,
      );
    } else if (data.type === 'AI_ANALYSIS_COMPLETED') {
      await this.notificationService.notifyAiAnalysisCompleted(
        data.userId,
        data.trackerId,
      );
    } else if (data.type === 'REVIEW_UPDATED') {
      await this.notificationService.notifyReviewUpdated(
        data.userId,
        data.trackerId,
        data.status,
      );
    }
  }
}
