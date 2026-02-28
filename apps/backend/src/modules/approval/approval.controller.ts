import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { ApprovalService } from './approval.service';
import { CreateApprovalDto } from './dto/create-approval.dto';
import { RequestApprovalDto } from './dto/request-approval.dto';
import { ApprovalDecisionDto, RejectApprovalDto } from './dto/approval-decision.dto';
import { CancelApprovalDto } from './dto/cancel-approval.dto';

@Controller('approvals')
export class ApprovalController {
  constructor(private readonly approvalService: ApprovalService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  create(@Body() body: CreateApprovalDto) {
    return this.approvalService.create(body);
  }

  @Get()
  list(@Query('project_id') projectId?: string, @Query('phase_id') phaseId?: string) {
    return this.approvalService.listByProject(projectId ?? '', phaseId);
  }

  @Post(':id/request')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  request(@Param('id') id: string, @Body() body: RequestApprovalDto) {
    return this.approvalService.request(id, body);
  }

  @Post(':id/approve')
  @Roles(UserRole.ADMIN)
  approve(@Param('id') id: string, @Body() body: ApprovalDecisionDto) {
    return this.approvalService.approve(id, body);
  }

  @Post(':id/reject')
  @Roles(UserRole.ADMIN)
  reject(@Param('id') id: string, @Body() body: RejectApprovalDto) {
    return this.approvalService.reject(id, body);
  }

  @Post(':id/cancel')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  cancel(@Param('id') id: string, @Body() body: CancelApprovalDto) {
    return this.approvalService.cancel(id, body);
  }
}
