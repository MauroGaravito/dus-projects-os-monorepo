import { Module } from '@nestjs/common';
import { ApprovalModule } from '../approval/approval.module';
import { PhaseModule } from '../phase/phase.module';
import { AnalysisController } from './analysis.controller';
import { ProjectController } from './project.controller';
import { ProjectFlowService } from './project-flow.service';
import { ProjectService } from './project.service';
import { IdeaService } from './idea.service';
import { AnalysisService } from './analysis.service';
import { TimeEntryService } from './time-entry.service';

@Module({
  imports: [PhaseModule, ApprovalModule],
  controllers: [ProjectController, AnalysisController],
  providers: [ProjectService, ProjectFlowService, IdeaService, AnalysisService, TimeEntryService],
})
export class ProjectModule {}
