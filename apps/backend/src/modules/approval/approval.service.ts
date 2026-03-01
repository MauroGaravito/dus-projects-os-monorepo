import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApprovalDecision,
  ApprovalStatus,
  ApprovalType,
  PhaseStatus,
  PhaseType,
  ProjectState,
  UserRole,
} from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class ApprovalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  private readonly approvalPhaseMap: Record<ApprovalType, PhaseType> = {
    [ApprovalType.GO_NO_GO]: PhaseType.ANALYSIS,
    [ApprovalType.SCOPE_APPROVAL]: PhaseType.PMV,
    [ApprovalType.BUDGET_APPROVAL]: PhaseType.PMV,
    [ApprovalType.FINAL_DELIVERY_APPROVAL]: PhaseType.BUILD,
    [ApprovalType.CHANGE_REQUEST_APPROVAL]: PhaseType.BUILD,
  };

  async create(data: {
    project_id: string;
    phase_id: string;
    approval_type: ApprovalType;
    requested_by?: string;
  }, actorUserId: string) {
    if (!actorUserId) {
      throw new BadRequestException('Actor is required');
    }
    await this.accessPolicy.assertCanMutateProject(data.project_id, { userId: actorUserId });
    const project = await this.prisma.project.findUnique({ where: { project_id: data.project_id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.state === ProjectState.CANCELLED || project.state === ProjectState.CLOSED) {
      throw new BadRequestException('Project is not eligible for approvals');
    }

    const phase = await this.prisma.phase.findUnique({ where: { phase_id: data.phase_id } });
    if (!phase) {
      throw new BadRequestException('Phase not found');
    }
    if (phase.project_id !== data.project_id) {
      throw new BadRequestException('Phase not found for project');
    }
    if (this.approvalPhaseMap[data.approval_type] !== phase.phase_type) {
      throw new BadRequestException('Approval type is not valid for phase');
    }
    if (phase.status === PhaseStatus.COMPLETED) {
      throw new ConflictException('Cannot create approval for completed phase');
    }

    const existing = await this.prisma.approval.findFirst({
      where: {
        project_id: data.project_id,
        phase_id: data.phase_id,
        approval_type: data.approval_type,
        status: { in: [ApprovalStatus.DRAFT, ApprovalStatus.REQUESTED] },
      },
    });
    if (existing) {
      throw new BadRequestException('Active approval already exists');
    }

    const approved = await this.prisma.approval.findFirst({
      where: {
        project_id: data.project_id,
        phase_id: data.phase_id,
        approval_type: data.approval_type,
        status: ApprovalStatus.APPROVED,
      },
    });
    if (approved) {
      throw new ConflictException('Approval already approved for this phase and type');
    }

    return this.prisma.approval.create({
      data: {
        project_id: data.project_id,
        phase_id: data.phase_id,
        approval_type: data.approval_type,
        status: ApprovalStatus.DRAFT,
        requested_by: actorUserId,
      },
    });
  }

  async request(
    approvalId: string,
    data: { request_summary: string; snapshot_data: any; requested_by?: string },
    actorUserId: string,
  ) {
    if (!actorUserId) {
      throw new BadRequestException('Actor is required');
    }
    const approval = await this.getById(approvalId);
    await this.accessPolicy.assertCanMutateProject(approval.project_id, { userId: actorUserId });
    if (approval.status !== ApprovalStatus.DRAFT) {
      throw new BadRequestException('Approval is not in Draft');
    }
    const requestSummary = typeof data.request_summary === 'string' ? data.request_summary.trim() : '';
    const snapshotData = data.snapshot_data;
    const snapshotIsObject =
      snapshotData !== null && typeof snapshotData === 'object' && !Array.isArray(snapshotData);
    if (!requestSummary || !snapshotIsObject) {
      throw new BadRequestException('Request summary and snapshot data are required');
    }

    await this.ensureProjectOpen(approval.project_id);

    return this.prisma.approval.update({
      where: { approval_id: approvalId },
      data: {
        status: ApprovalStatus.REQUESTED,
        request_summary: requestSummary,
        snapshot_data: snapshotData,
        requested_by: actorUserId ?? approval.requested_by,
        requested_at: new Date(),
      },
    });
  }

  async approve(approvalId: string, data: { decided_by?: string; decision_comment?: string }, actorUserId: string) {
    const approval = await this.getById(approvalId);
    if (approval.status !== ApprovalStatus.REQUESTED) {
      throw new BadRequestException('Approval is not Requested');
    }
    if (!actorUserId) {
      throw new BadRequestException('Decided by is required');
    }
    const actor = await this.prisma.user.findUnique({
      where: { user_id: actorUserId },
      select: { role: true, is_active: true },
    });
    if (!actor || !actor.is_active || actor.role !== UserRole.ADMIN) {
      throw new BadRequestException('Admin actor is required');
    }

    await this.ensureProjectOpen(approval.project_id);

    return this.prisma.approval.update({
      where: { approval_id: approvalId },
      data: {
        status: ApprovalStatus.APPROVED,
        decided_by: actorUserId,
        decided_at: new Date(),
        decision: ApprovalDecision.APPROVED,
        decision_comment: data.decision_comment,
      },
    });
  }

  async reject(approvalId: string, data: { decided_by?: string; decision_comment: string }, actorUserId: string) {
    const approval = await this.getById(approvalId);
    if (approval.status !== ApprovalStatus.REQUESTED) {
      throw new BadRequestException('Approval is not Requested');
    }
    if (!data.decision_comment || !actorUserId) {
      throw new BadRequestException('Decision comment and decided by are required');
    }
    const actor = await this.prisma.user.findUnique({
      where: { user_id: actorUserId },
      select: { role: true, is_active: true },
    });
    if (!actor || !actor.is_active || actor.role !== UserRole.ADMIN) {
      throw new BadRequestException('Admin actor is required');
    }

    await this.ensureProjectOpen(approval.project_id);

    return this.prisma.approval.update({
      where: { approval_id: approvalId },
      data: {
        status: ApprovalStatus.REJECTED,
        decided_by: actorUserId,
        decided_at: new Date(),
        decision: ApprovalDecision.REJECTED,
        decision_comment: data.decision_comment,
      },
    });
  }

  async cancel(approvalId: string, data: { reason?: string } | undefined, actorUserId: string) {
    if (!actorUserId) {
      throw new BadRequestException('Actor is required');
    }
    const approval = await this.getById(approvalId);
    await this.accessPolicy.assertCanMutateProject(approval.project_id, { userId: actorUserId });
    if (
      approval.status !== ApprovalStatus.DRAFT &&
      approval.status !== ApprovalStatus.REQUESTED
    ) {
      throw new BadRequestException('Approval cannot be cancelled');
    }

    await this.ensureProjectOpen(approval.project_id);

    const reason = data?.reason;
    const requestNotes = reason
      ? approval.request_notes
        ? `${approval.request_notes}\nCANCEL: ${reason}`
        : `CANCEL: ${reason}`
      : approval.request_notes;

    return this.prisma.approval.update({
      where: { approval_id: approvalId },
      data: {
        status: ApprovalStatus.CANCELLED,
        request_notes: requestNotes,
      },
    });
  }

  async listByProject(projectId: string, phaseId: string | undefined, user: AuthUser) {
    if (!projectId) {
      throw new BadRequestException('Project id is required');
    }
    await this.accessPolicy.assertCanReadProject(projectId, user);

    return this.prisma.approval.findMany({
      where: {
        project_id: projectId,
        ...(phaseId ? { phase_id: phaseId } : {}),
      },
      orderBy: { created_at: 'asc' },
      select: {
        approval_id: true,
        approval_type: true,
        status: true,
        project_id: true,
        phase_id: true,
        requested_by: true,
        request_summary: true,
        snapshot_data: true,
        created_at: true,
      },
    });
  }

  async hasPendingApprovals(projectId: string) {
    const count = await this.prisma.approval.count({
      where: { project_id: projectId, status: ApprovalStatus.REQUESTED },
    });
    return count > 0;
  }

  async hasPendingApprovalsForPhase(phaseId: string) {
    const count = await this.prisma.approval.count({
      where: { phase_id: phaseId, status: ApprovalStatus.REQUESTED },
    });
    return count > 0;
  }

  private async getById(approvalId: string) {
    const approval = await this.prisma.approval.findUnique({ where: { approval_id: approvalId } });
    if (!approval) {
      throw new NotFoundException('Approval not found');
    }
    return approval;
  }

  private async ensureProjectOpen(projectId: string) {
    const project = await this.prisma.project.findUnique({ where: { project_id: projectId } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.state === ProjectState.CANCELLED || project.state === ProjectState.CLOSED) {
      throw new BadRequestException('Project is not eligible for approvals');
    }
  }
}
