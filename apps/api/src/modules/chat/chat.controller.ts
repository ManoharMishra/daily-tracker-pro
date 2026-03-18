import { Body, Controller, Post, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatRequestDto } from './dto';

interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
  };
}

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async chat(@Req() req: AuthRequest, @Body() body: ChatRequestDto) {
    const userId = req.user?.userId as string;
    return this.chatService.chat(userId, body);
  }
}