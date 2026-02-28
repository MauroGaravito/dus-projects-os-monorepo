import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { RequireProjectOwnership } from '../../common/access/project-ownership.decorator';
import { MilestoneService } from './milestone.service';
import { CreateMilestoneDto, UpdateMilestoneDto } from './dto/create-milestone.dto';
import { CompletePhaseDto, PhaseReasonDto } from '../phase/dto/complete-phase.dto';

@Controller('milestones')
export class MilestoneController {
  constructor(private readonly milestoneService: MilestoneService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectBody', key: 'project_id' }])
  create(@Body() body: CreateMilestoneDto) {
    return this.milestoneService.create({
      ...body,
      target_date: body.target_date ? new Date(body.target_date) : undefined,
    });
  }

  @Get()
  list(@Query('project_id') projectId?: string) {
    return this.milestoneService.listByProject(projectId ?? '');
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'milestoneParam', key: 'id' }])
  update(@Param('id') id: string, @Body() body: UpdateMilestoneDto) {
    return this.milestoneService.update(id, {
      name: body.name,
      description: body.description,
      target_date: body.target_date ? new Date(body.target_date) : undefined,
      notes: body.notes,
      phase_id: body.phase_id,
    });
  }

  @Post(':id/complete')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'milestoneParam', key: 'id' }])
  complete(@Param('id') id: string, @Body() body: CompletePhaseDto) {
    return this.milestoneService.complete(id, body?.completion_notes);
  }

  @Post(':id/block')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'milestoneParam', key: 'id' }])
  block(@Param('id') id: string, @Body() body: PhaseReasonDto) {
    return this.milestoneService.block(id, body.reason);
  }

  @Post(':id/unblock')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'milestoneParam', key: 'id' }])
  unblock(@Param('id') id: string) {
    return this.milestoneService.unblock(id);
  }
}
