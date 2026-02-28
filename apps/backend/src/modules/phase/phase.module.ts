import { Module } from '@nestjs/common';
import { ApprovalModule } from '../approval/approval.module';
import { MilestoneModule } from '../milestone/milestone.module';
import { PhaseController } from './phase.controller';
import { PhaseService } from './phase.service';

@Module({
  imports: [MilestoneModule, ApprovalModule],
  controllers: [PhaseController],
  providers: [PhaseService],
  exports: [PhaseService],
})
export class PhaseModule {}
