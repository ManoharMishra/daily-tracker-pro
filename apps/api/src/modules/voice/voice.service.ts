import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';
import { TRANSCRIPTION_QUEUE } from '../../queues/queues.module';

interface TranscriptionJob {
  userId: string;
  audioPath: string;
  date?: string;
  attachments?: any;
}

@Injectable()
export class VoiceService {
  constructor(
    @InjectQueue(TRANSCRIPTION_QUEUE)
    private readonly transcriptionQueue: Queue,
  ) {}

  async storeFile(file: Express.Multer.File): Promise<string> {
    // For now, store on local disk under ./uploads/voice
    const path = `uploads/voice/${Date.now()}-${file.originalname}`;
    const fs = await import('fs/promises');
    await fs.mkdir('uploads/voice', { recursive: true });
    await fs.writeFile(path, file.buffer);
    return path;
  }

  async enqueueTranscription(job: TranscriptionJob) {
    await this.transcriptionQueue.add('transcribe-audio', job);
  }
}