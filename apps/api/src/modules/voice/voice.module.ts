import { Module } from '@nestjs/common';
import { QueuesModule } from '../../queues/queues.module';
import { VoiceService } from './voice.service';
import { VoiceController } from './voice.controller';

@Module({
  imports: [QueuesModule],
  providers: [VoiceService],
  controllers: [VoiceController],
})
export class VoiceModule {}