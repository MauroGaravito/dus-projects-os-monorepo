import { BadRequestException, Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { PhaseType, UserRole } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { RequireProjectOwnership } from '../../common/access/project-ownership.decorator';
import { ExecuteSkillDto } from './dto/execute-skill.dto';
import { SkillService } from './skill.service';

type RequestUser = { user?: { userId?: string } };

@Controller('skills')
export class SkillController {
  constructor(private readonly skillService: SkillService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  listSkills(@Query('phase') phase?: string) {
    return this.skillService.listSkills(phase ? this.normalizePhase(phase) : undefined);
  }

  @Get('audit')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  listAudit(
    @Query('project_id') projectId?: string,
    @Query('phase') phase?: string,
    @Query('skill_id') skillId?: string,
  ) {
    return this.skillService.listAudit(projectId, phase ? this.normalizePhase(phase) : undefined, skillId);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  getSkill(@Param('id') id: string) {
    return this.skillService.getSkill(id);
  }

  @Get(':id/audit')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  getSkillAudit(@Param('id') id: string, @Query('project_id') projectId?: string, @Query('phase') phase?: string) {
    return this.skillService.listAudit(projectId, phase ? this.normalizePhase(phase) : undefined, id);
  }

  @Post(':id/execute')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectBody', key: 'project_id' }])
  execute(@Param('id') id: string, @Body() body: ExecuteSkillDto, @Req() req: RequestUser) {
    return this.skillService.executeSkill(id, body, req.user?.userId ?? '');
  }

  private normalizePhase(phase: string): PhaseType {
    const normalized = (phase ?? '').trim().toUpperCase();
    if (!normalized || !Object.values(PhaseType).includes(normalized as PhaseType)) {
      throw new BadRequestException('Invalid phase value');
    }
    return normalized as PhaseType;
  }
}
