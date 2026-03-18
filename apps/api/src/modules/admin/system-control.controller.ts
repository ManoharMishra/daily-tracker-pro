import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../../common/roles/roles.guard';
import { Roles } from '../../common/roles/roles.decorator';
import { Role } from '../../common/roles/role.enum';
import { PrismaService } from '../../prisma/prisma.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('system')
export class SystemControlController {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------
  // Department management
  // ---------------------------
  @Get('departments')
  listDepartments() {
    return this.prisma.department.findMany({ orderBy: { name: 'asc' } });
  }

  @Post('departments')
  async createDepartment(@Body() body: { name: string }) {
    return this.prisma.department.create({ data: { name: body.name.trim() } });
  }

  // ---------------------------
  // Tracker questions (AI Question Builder)
  // ---------------------------
  @Post('tracker-questions')
  createTrackerQuestion(
    @Body()
    body: {
      question: string;
      questionEn?: string;
      questionHi?: string;
      order: number;
    },
  ) {
    const qEn = (body.questionEn ?? body.question ?? '').trim();
    const qHi = String(body.questionHi ?? '').trim();
    return this.prisma.aiQuestion.create({
      data: {
        question: body.question.trim(),
        questionEn: qEn,
        questionHi: qHi,
        order: body.order,
      },
    });
  }

  @Patch('tracker-questions/:id')
  updateTrackerQuestion(
    @Param('id') id: string,
    @Body()
    body: {
      question?: string;
      questionEn?: string;
      questionHi?: string;
      order?: number;
    },
  ) {
    return this.prisma.aiQuestion.update({
      where: { id },
      data: {
        question: body.question != null ? body.question.trim() : undefined,
        questionEn: body.questionEn != null ? body.questionEn.trim() : undefined,
        questionHi: body.questionHi != null ? body.questionHi.trim() : undefined,
        order: body.order ?? undefined,
      },
    });
  }

  @Delete('tracker-questions/:id')
  deleteTrackerQuestion(@Param('id') id: string) {
    return this.prisma.aiQuestion.delete({ where: { id } });
  }

  // ---------------------------
  // Tracker template
  // ---------------------------
  @Patch('tracker-template')
  async upsertTrackerTemplate(@Body() body: { templateText: string }) {
    const existing = await this.prisma.trackerTemplate.findFirst();
    if (!existing) {
      return this.prisma.trackerTemplate.create({
        data: { templateText: body.templateText },
      });
    }
    return this.prisma.trackerTemplate.update({
      where: { id: existing.id },
      data: { templateText: body.templateText },
    });
  }

  // ---------------------------
  // Basic AI config
  // ---------------------------
  @Get('ai-config')
  async getAiConfig() {
    const rows = await this.prisma.aiConfig.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 1,
    });
    return rows[0] ?? null;
  }

  @Patch('ai-config')
  async upsertAiConfig(@Body() body: { tone?: string; summaryStyle?: string }) {
    const existing = await this.prisma.aiConfig.findFirst();
    if (!existing) {
      return this.prisma.aiConfig.create({
        data: {
          tone: body.tone ?? 'formal',
          summaryStyle: body.summaryStyle ?? 'concise',
        },
      });
    }
    return this.prisma.aiConfig.update({
      where: { id: existing.id },
      data: {
        tone: body.tone ?? undefined,
        summaryStyle: body.summaryStyle ?? undefined,
      },
    });
  }
}

