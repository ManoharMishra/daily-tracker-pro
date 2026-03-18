import { Controller, Get, Param } from '@nestjs/common';
import { AiAnalysisService } from './ai-analysis.service';

@Controller('ai-reports')
export class AiAnalysisController {
  constructor(private readonly aiAnalysisService: AiAnalysisService) {}

  @Get(':trackerId')
  getByTracker(@Param('trackerId') trackerId: string) {
    return this.aiAnalysisService.getReportByTrackerId(trackerId);
  }
}