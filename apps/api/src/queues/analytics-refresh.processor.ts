import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bullmq';
import { ANALYTICS_REFRESH_QUEUE } from './queues.module';
import { AnalyticsService } from '../modules/analytics/analytics.service';
import { Role } from '../common/roles/role.enum';

interface AnalyticsRefreshJob {
  from?: string;
  to?: string;
}

@Processor(ANALYTICS_REFRESH_QUEUE)
export class AnalyticsRefreshProcessor {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Process('refresh-team-analytics')
  async handle(job: Job<AnalyticsRefreshJob>) {
    const { from, to } = job.data;
    // Queue job is a global refresh; treat as admin override.
    await this.analyticsService.getTeamAnalytics('SYSTEM', Role.ADMIN, {
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    });
    // Results are not persisted yet; this can be extended to cache results.
  }
}