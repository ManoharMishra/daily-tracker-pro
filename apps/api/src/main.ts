import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import pinoHttp from 'pino-http';
import { LoggingInterceptor } from './common/logging/logging.interceptor';
import { AllExceptionsFilter } from './common/logging/all-exceptions.filter';
import { ResponseInterceptor } from './common/response/response.interceptor';
import { ExpressAdapter } from '@bull-board/express';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { Queue } from 'bullmq';
import { AI_ANALYSIS_QUEUE, TRANSCRIPTION_QUEUE, NOTIFICATION_QUEUE, ANALYTICS_REFRESH_QUEUE } from './queues/queues.module';
import IORedis from 'ioredis';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  app.use(
    pinoHttp({
      transport:
        process.env.NODE_ENV !== 'production'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    }),
  );

  app.useGlobalInterceptors(new LoggingInterceptor(), new ResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  const configService = app.get(ConfigService);
  const port = process.env.APP_PORT || 5000;

  const redisUrl = configService.get<string>('REDIS_URL') ?? 'redis://localhost:6379';
  const connection = new IORedis(redisUrl) as any;

  const aiQueue = new Queue(AI_ANALYSIS_QUEUE, { connection });
  const transcriptionQueue = new Queue(TRANSCRIPTION_QUEUE, { connection });
  const notificationQueue = new Queue(NOTIFICATION_QUEUE, { connection });
  const analyticsQueue = new Queue(ANALYTICS_REFRESH_QUEUE, { connection });

  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath('/admin/queues');

  createBullBoard({
    queues: [
      new BullMQAdapter(aiQueue),
      new BullMQAdapter(transcriptionQueue),
      new BullMQAdapter(notificationQueue),
      new BullMQAdapter(analyticsQueue),
    ],
    serverAdapter,
  });

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.use('/admin/queues', serverAdapter.getRouter());

  await app.listen(port);
}

bootstrap();