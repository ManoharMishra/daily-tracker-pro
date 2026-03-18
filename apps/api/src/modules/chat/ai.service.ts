import { Injectable } from '@nestjs/common';

@Injectable()
export class AiService {
  async generateReply(prompt: string): Promise<string> {
    // TODO: integrate with real AI provider (e.g. OpenAI)
    return `AI reply based on: ${prompt.slice(0, 200)}`;
  }
}