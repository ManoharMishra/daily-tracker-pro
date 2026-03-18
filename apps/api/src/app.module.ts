import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { ConfigModule } from './config/config.module';
import { HealthModule } from './modules/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { QueuesModule } from './queues/queues.module';
import { AppGateway } from './gateways/app.gateway';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { TrackerModule } from './modules/tracker/tracker.module';
import { RoutesModule } from './routes/routes.module';
import { ChatModule } from './modules/chat/chat.module';
import { VoiceModule } from './modules/voice/voice.module';
import { AiAnalysisModule } from './modules/ai-analysis/ai-analysis.module';
import { NotificationModule } from './modules/notification/notification.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ManagerReviewModule } from './modules/manager-review/manager-review.module';
import { AdminModule } from './modules/admin/admin.module';
import { TaskModule } from './modules/task/task.module';
import { AiQuestionsModule } from './modules/ai-questions/ai-questions.module';
import { DepartmentModule } from './modules/department/department.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { ThreadModule } from './modules/thread/thread.module';
import { TranscriptionProcessor } from './queues/transcription.processor';
import { AiAnalysisProcessor } from './queues/ai-analysis.processor';
import { NotificationProcessor } from './queues/notification.processor';
import { AnalyticsRefreshProcessor } from './queues/analytics-refresh.processor';

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
    }),
    ConfigModule,
    PrismaModule,
    QueuesModule,
    HealthModule,
    AuthModule,
    UserModule,
    TrackerModule,
    RoutesModule,
    ChatModule,
    VoiceModule,
    AiAnalysisModule,
    NotificationModule,
    AnalyticsModule,
    ManagerReviewModule,
    AdminModule,
    TaskModule,
    AiQuestionsModule,
    DepartmentModule,
    AlertsModule,
    ThreadModule,
  ],
  providers: [
    AppGateway,
    TranscriptionProcessor,
    AiAnalysisProcessor,
    NotificationProcessor,
    AnalyticsRefreshProcessor,
  ],
})
export class AppModule {}