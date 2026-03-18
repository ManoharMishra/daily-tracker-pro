import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { ContextBuilderService } from './context-builder.service';
import { RuleEngineModule } from '../rule-engine/rule-engine.module';

@Module({
  imports: [PrismaModule, RuleEngineModule],
  providers: [ChatService, ContextBuilderService],
  controllers: [ChatController],
})
export class ChatModule {}