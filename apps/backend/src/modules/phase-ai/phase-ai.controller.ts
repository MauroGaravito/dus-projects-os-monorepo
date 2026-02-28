import { BadRequestException, Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { PhaseType, UserRole } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { PhaseAiAssistDto } from './dto/phase-ai-assist.dto';
import { PhaseAiService } from './phase-ai.service';

@Controller('ai/phases')
export class PhaseAiController {
  constructor(private readonly phaseAiService: PhaseAiService) {}

  @Get(':projectId/capabilities')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  getCapabilities(@Param('projectId') projectId: string, @Query('phase') phase: string) {
    return this.phaseAiService.getCapabilities(projectId, this.normalizePhase(phase));
  }

  @Get(':projectId/context')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  getContext(@Param('projectId') projectId: string, @Query('phase') phase: string) {
    return this.phaseAiService.getPhaseContext(projectId, this.normalizePhase(phase));
  }

  @Post(':projectId/assist')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  assist(@Param('projectId') projectId: string, @Body() body: PhaseAiAssistDto) {
    return this.phaseAiService.assistPhase(projectId, body);
  }

  private normalizePhase(phase: string): PhaseType {
    const normalized = (phase ?? '').trim().toUpperCase();
    if (!normalized || !Object.values(PhaseType).includes(normalized as PhaseType)) {
      throw new BadRequestException('Invalid phase value');
    }
    return normalized as PhaseType;
  }
}
