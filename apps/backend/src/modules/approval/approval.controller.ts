import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { Roles } from '../../auth/roles.decorator';
import { ProjectOwnershipExempt } from '../../common/access/project-ownership-exempt.decorator';
import { RequireProjectOwnership } from '../../common/access/project-ownership.decorator';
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
  @RequireProjectOwnership([
    { type: 'projectBody', key: 'project_id' },
    { type: 'phaseBody', key: 'phase_id' },
  ])
  create(@Body() body: CreateApprovalDto, @Req() req: { user?: AuthUser }) {
    return this.approvalService.create(body, req.user?.userId ?? '');
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  list(@Query('project_id') projectId: string, @Query('phase_id') phaseId: string | undefined, @Req() req: { user?: AuthUser }) {
    return this.approvalService.listByProject(projectId, phaseId, req.user ?? {});
  }

  @Post(':id/request')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'approvalParam', key: 'id' }])
  request(@Param('id') id: string, @Body() body: RequestApprovalDto, @Req() req: { user?: AuthUser }) {
    return this.approvalService.request(id, body, req.user?.userId ?? '');
  }

  @Post(':id/approve')
  @Roles(UserRole.ADMIN)
  @ProjectOwnershipExempt('admin-only approval decision')
  approve(@Param('id') id: string, @Body() body: ApprovalDecisionDto, @Req() req: { user?: AuthUser }) {
    return this.approvalService.approve(id, body, req.user?.userId ?? '');
  }

  @Post(':id/reject')
  @Roles(UserRole.ADMIN)
  @ProjectOwnershipExempt('admin-only approval decision')
  reject(@Param('id') id: string, @Body() body: RejectApprovalDto, @Req() req: { user?: AuthUser }) {
    return this.approvalService.reject(id, body, req.user?.userId ?? '');
  }

  @Post(':id/cancel')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'approvalParam', key: 'id' }])
  cancel(@Param('id') id: string, @Body() body: CancelApprovalDto, @Req() req: { user?: AuthUser }) {
    return this.approvalService.cancel(id, body, req.user?.userId ?? '');
  }
}
