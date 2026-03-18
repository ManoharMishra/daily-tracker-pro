import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bullmq';
import { TRANSCRIPTION_QUEUE, AI_ANALYSIS_QUEUE } from './queues.module';
import { PrismaService } from '../prisma/prisma.service';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';
import { TrackerVisibility } from '@prisma/client';

interface TranscriptionJob {
  userId: string;
  audioPath: string;
  date?: string;
  attachments?: any;
}

@Processor(TRANSCRIPTION_QUEUE)
export class TranscriptionProcessor {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(AI_ANALYSIS_QUEUE)
    private readonly aiQueue: Queue,
  ) {}

  @Process('transcribe-audio')
  async handle(job: Job<TranscriptionJob>) {
    const { userId, audioPath, date } = job.data;

    // TODO: integrate real STT provider using audioPath
    const text = await this.callStt(audioPath);

    if (!text.trim()) {
      return;
    }

    const tracker = await this.prisma.dailyTracker.create({
      data: {
        authorId: userId,
        content: text,
        visibility: TrackerVisibility.MANAGER,
        date: date ? new Date(date) : new Date(),
      },
    });

    await this.aiQueue.add('analyze-tracker', {
      trackerId: tracker.id,
      content: tracker.content,
    });
  }

  private async callStt(audioPath: string): Promise<string> {
    // Stub transcription result
    return `Transcribed text from ${audioPath}`;
  }
}