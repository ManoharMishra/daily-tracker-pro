import { InjectQueue, Process, Processor } from '@nestjs/bull';
import { Job, Queue } from 'bullmq';
import { AI_ANALYSIS_QUEUE } from './queues.module';
import { AiAnalysisService } from '../modules/ai-analysis/ai-analysis.service';

export interface AnalyzeTrackerJob {
  trackerId: string;
  content: string;
}

@Processor(AI_ANALYSIS_QUEUE)
export class AiAnalysisProcessor {
  constructor(
    private readonly aiAnalysisService: AiAnalysisService,
    @InjectQueue(AI_ANALYSIS_QUEUE)
    private readonly aiQueue: Queue,
  ) {}

  @Process('analyze-tracker')
  async handle(job: Job<AnalyzeTrackerJob>) {
    const { trackerId, content } = job.data;
    await this.aiAnalysisService.analyzeTracker(trackerId, content);
  }
}
