import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ConfigModule, ConfigService } from '@nestjs/config';

export const AI_ANALYSIS_QUEUE = 'ai-analysis';
export const TRANSCRIPTION_QUEUE = 'transcription';
export const NOTIFICATION_QUEUE = 'notification';
export const ANALYTICS_REFRESH_QUEUE = 'analytics-refresh';

@Global()
@Module({
  imports: [
    ConfigModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get('REDIS_HOST') || 'localhost',
          port: Number(configService.get('REDIS_PORT')) || 6379,
        },
      }),
    }),
    BullModule.registerQueue({
      name: AI_ANALYSIS_QUEUE,
    }),
    BullModule.registerQueue({
      name: TRANSCRIPTION_QUEUE,
    }),
    BullModule.registerQueue({
      name: NOTIFICATION_QUEUE,
    }),
    BullModule.registerQueue({
      name: ANALYTICS_REFRESH_QUEUE,
    }),
  ],
  exports: [BullModule],
})
export class QueuesModule {}