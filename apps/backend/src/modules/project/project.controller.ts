import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { RequireProjectOwnership } from '../../common/access/project-ownership.decorator';
import { ProjectFlowService } from './project-flow.service';
import { ProjectService } from './project.service';
import { IdeaService } from './idea.service';
import { AnalysisService } from './analysis.service';
import { TimeEntryService } from './time-entry.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectPlanningDto } from './dto/update-project-planning.dto';
import { CreateIdeaDto } from './dto/create-idea.dto';
import { UpdateIdeaDto } from './dto/update-idea.dto';
import { CreateAnalysisDto } from './dto/create-analysis.dto';
import { ProjectTransitionDto } from './dto/project-transition.dto';

type RequestUser = { user?: { userId?: string; role?: UserRole } };

@Controller('projects')
export class ProjectController {
  constructor(
    private readonly projectService: ProjectService,
    private readonly projectFlowService: ProjectFlowService,
    private readonly ideaService: IdeaService,
    private readonly analysisService: AnalysisService,
    private readonly timeEntryService: TimeEntryService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  create(@Body() body: CreateProjectDto, @Req() req: RequestUser) {
    return this.projectService.create({
      ...body,
      created_by: req.user?.userId,
    });
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  findAll(@Req() req: RequestUser) {
    return this.projectService.findAll(req.user ?? {});
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  findById(@Param('id') id: string, @Req() req: RequestUser) {
    return this.projectService.findById(id, req.user ?? {});
  }

  @Get(':id/pmv-readiness')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  getPmvReadiness(@Param('id') id: string, @Req() req: RequestUser) {
    return this.projectService.getPmvReadiness(id, req.user ?? {});
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectParam', key: 'id' }])
  updatePlanning(
    @Param('id') id: string,
    @Body() body: UpdateProjectPlanningDto,
    @Req() req: RequestUser,
  ) {
    return this.projectService.updatePlanning(id, req.user ?? {}, body ?? {});
  }

  @Post(':id/time-entries')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  createTimeEntry(
    @Param('id') id: string,
    @Body() body: { hours?: number; note?: string },
    @Req() req: RequestUser,
  ) {
    return this.timeEntryService.createTimeEntry(id, req.user ?? {}, body ?? {});
  }

  @Get(':id/time-entries')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  listTimeEntries(@Param('id') id: string, @Req() req: RequestUser, @Query('phase') phase?: string) {
    return this.timeEntryService.listTimeEntries(id, req.user ?? {}, phase);
  }

  @Get(':id/idea')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  getIdea(@Param('id') id: string, @Req() req: RequestUser) {
    return this.ideaService.getByProjectId(id, req.user ?? {});
  }

  @Post(':id/idea')
  createIdea(@Param('id') id: string, @Body() body: CreateIdeaDto) {
    return this.ideaService.create(id, {
      description: body.description,
      sources: body.sources as Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput,
    });
  }

  @Patch(':id/idea')
  updateIdea(@Param('id') id: string, @Body() body: UpdateIdeaDto) {
    return this.ideaService.update(id, {
      description: body.description,
      sources: body.sources as Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput,
    });
  }

  @Get(':id/analysis')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  getAnalysis(@Param('id') id: string, @Req() req: RequestUser) {
    return this.analysisService.getByProjectId(id, req.user ?? {});
  }

  @Post(':id/analysis')
  createAnalysis(@Param('id') id: string, @Body() body: CreateAnalysisDto) {
    return this.analysisService.create(id, body);
  }

  @Post(':id/activate')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectParam', key: 'id' }])
  activate(@Param('id') id: string, @Req() req: RequestUser) {
    return this.projectFlowService.transition(id, 'activate', undefined, req.user?.userId ?? '');
  }

  @Post(':id/hold')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectParam', key: 'id' }])
  hold(@Param('id') id: string, @Body() body: ProjectTransitionDto, @Req() req: RequestUser) {
    return this.projectFlowService.transition(id, 'hold', body.reason, req.user?.userId ?? '');
  }

  @Post(':id/resume')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectParam', key: 'id' }])
  resume(@Param('id') id: string, @Req() req: RequestUser) {
    return this.projectFlowService.transition(id, 'resume', undefined, req.user?.userId ?? '');
  }

  @Post(':id/cancel')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectParam', key: 'id' }])
  cancel(@Param('id') id: string, @Body() body: ProjectTransitionDto, @Req() req: RequestUser) {
    return this.projectFlowService.transition(id, 'cancel', body.reason, req.user?.userId ?? '');
  }

  @Post(':id/close')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectParam', key: 'id' }])
  close(@Param('id') id: string, @Body() body: ProjectTransitionDto, @Req() req: RequestUser) {
    return this.projectFlowService.transition(id, 'close', body.reason, req.user?.userId ?? '');
  }
}
