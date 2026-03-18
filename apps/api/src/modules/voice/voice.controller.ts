import {
  Body,
  Controller,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { VoiceService } from './voice.service';

interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
  };
}

@Controller('voice')
export class VoiceController {
  constructor(private readonly voiceService: VoiceService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @Req() req: AuthRequest,
    @UploadedFile() file: Express.Multer.File,
    @Body('date') date?: string,
  ) {
    const userId = req.user?.userId as string;
    const audioPath = await this.voiceService.storeFile(file);
    await this.voiceService.enqueueTranscription({
      userId,
      audioPath,
      date,
    });
    return { status: 'queued' };
  }
}