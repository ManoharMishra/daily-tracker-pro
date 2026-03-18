import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ContextBuilderService } from './context-builder.service';
import { ChatRequestDto, ChatResponseDto } from './dto';
import { RuleEngineService } from '../rule-engine/rule-engine.service';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rules: RuleEngineService,
    private readonly contextBuilder: ContextBuilderService,
  ) {}

  async chat(userId: string, dto: ChatRequestDto): Promise<ChatResponseDto> {
    const context = await this.contextBuilder.buildContextForUser(
      userId,
      dto.contextType ?? 'self',
    );

    const reply = this.rules.generateChatReply(dto.message, context);

    await this.prisma.chatMessage.createMany({
      data: [
        {
          userId,
          role: 'user',
          content: dto.message,
          contextType: dto.contextType ?? 'self',
        },
        {
          userId,
          role: 'assistant',
          content: reply,
          contextType: dto.contextType ?? 'self',
        },
      ],
    });

    return { reply };
  }
}