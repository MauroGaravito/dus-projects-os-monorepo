import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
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
  create(@Body() body: CreateMilestoneDto, @Req() req: { user?: AuthUser }) {
    return this.milestoneService.create({
      ...body,
      target_date: body.target_date ? new Date(body.target_date) : undefined,
    }, req.user?.userId ?? '');
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  list(@Query('project_id') projectId: string, @Req() req: { user?: AuthUser }) {
    return this.milestoneService.listByProject(projectId, req.user ?? {});
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'milestoneParam', key: 'id' }])
  update(@Param('id') id: string, @Body() body: UpdateMilestoneDto, @Req() req: { user?: AuthUser }) {
    return this.milestoneService.update(id, {
      name: body.name,
      description: body.description,
      target_date: body.target_date ? new Date(body.target_date) : undefined,
      notes: body.notes,
      phase_id: body.phase_id,
    }, req.user?.userId ?? '');
  }

  @Post(':id/complete')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'milestoneParam', key: 'id' }])
  complete(@Param('id') id: string, @Body() body: CompletePhaseDto, @Req() req: { user?: AuthUser }) {
    return this.milestoneService.complete(id, body?.completion_notes, req.user?.userId ?? '');
  }

  @Post(':id/block')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'milestoneParam', key: 'id' }])
  block(@Param('id') id: string, @Body() body: PhaseReasonDto, @Req() req: { user?: AuthUser }) {
    return this.milestoneService.block(id, body.reason, req.user?.userId ?? '');
  }

  @Post(':id/unblock')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'milestoneParam', key: 'id' }])
  unblock(@Param('id') id: string, @Req() req: { user?: AuthUser }) {
    return this.milestoneService.unblock(id, req.user?.userId ?? '');
  }
}
