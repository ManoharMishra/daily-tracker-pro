export interface ChatRequestDto {
  message: string;
  contextType?: 'self' | 'team';
}

export interface ChatResponseDto {
  reply: string;
}