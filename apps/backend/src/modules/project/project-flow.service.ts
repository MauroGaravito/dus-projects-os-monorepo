import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PhaseStatus, PhaseType, ProjectState } from '@prisma/client';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ApprovalService } from '../approval/approval.service';
import { PhaseService } from '../phase/phase.service';

type ProjectAction = 'activate' | 'hold' | 'resume' | 'cancel' | 'close';

@Injectable()
export class ProjectFlowService {
  private readonly transitions: Record<ProjectAction, ProjectState[]> = {
    activate: [ProjectState.DRAFT],
    hold: [ProjectState.ACTIVE],
    resume: [ProjectState.ON_HOLD],
    cancel: [ProjectState.ACTIVE, ProjectState.ON_HOLD],
    close: [ProjectState.ACTIVE],
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly phaseService: PhaseService,
    private readonly approvalService: ApprovalService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async transition(projectId: string, action: ProjectAction, reason: string | undefined, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    await this.accessPolicy.assertCanMutateProject(projectId, { userId: actorId });
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const allowedStates = this.transitions[action];
    if (!allowedStates.includes(project.state)) {
      throw new ConflictException(`Cannot ${action} from ${project.state}`);
    }

    if (action === 'activate') {
      if (!project.project_code || !project.name || !project.owner_id) {
        throw new BadRequestException('Project identity is incomplete');
      }
      const hasInitialPhase = await this.phaseService.hasInitialPhase(projectId);
      if (!hasInitialPhase) {
        throw new BadRequestException('Initial phase not found');
      }

      return this.prisma.$transaction(async (tx) => {
        await tx.project.update({
          where: { project_id: projectId },
          data: {
            state: ProjectState.ACTIVE,
            phase: PhaseType.IDEA,
            is_standby: false,
            ...this.actorUpdate(actorId),
          },
        });

        await tx.phase.updateMany({
          where: {
            project_id: projectId,
            phase_type: PhaseType.IDEA,
            status: PhaseStatus.NOT_STARTED,
          },
          data: {
            status: PhaseStatus.ACTIVE,
            ...this.actorUpdate(actorId),
          },
        });

        return tx.project.findUnique({ where: { project_id: projectId } });
      });
    }

    if (action === 'hold') {
      if (!reason) {
        throw new BadRequestException('Hold reason required');
      }
      return this.prisma.project.update({
        where: { project_id: projectId },
        data: {
          state: ProjectState.ON_HOLD,
          is_standby: true,
          ...this.actorUpdate(actorId),
        },
      });
    }

    if (action === 'resume') {
      return this.prisma.project.update({
        where: { project_id: projectId },
        data: {
          state: ProjectState.ACTIVE,
          is_standby: false,
          ...this.actorUpdate(actorId),
        },
      });
    }

    if (action === 'cancel') {
      if (!reason) {
        throw new BadRequestException('Cancel reason required');
      }
      return this.prisma.project.update({
        where: { project_id: projectId },
        data: {
          state: ProjectState.CANCELLED,
          is_cancelled: true,
          cancelled_reason: reason,
          ...this.actorUpdate(actorId),
        },
      });
    }

    if (action === 'close') {
      if (!reason) {
        throw new BadRequestException('Close reason required');
      }
      const buildCompleted = await this.phaseService.isBuildPhaseCompleted(projectId);
      if (!buildCompleted) {
        throw new BadRequestException('Build phase is not completed');
      }
      const hasPendingApprovals = await this.approvalService.hasPendingApprovals(projectId);
      if (hasPendingApprovals) {
        throw new BadRequestException('Pending approvals exist');
      }
      return this.prisma.project.update({
        where: { project_id: projectId },
        data: {
          state: ProjectState.CLOSED,
          is_closed: true,
          closed_reason: reason,
          ...this.actorUpdate(actorId),
        },
      });
    }

    throw new ConflictException(`Cannot ${action} from ${project.state}`);
  }

  private actorUpdate(actorId?: string): { updated_by?: string } {
    return actorId ? { updated_by: actorId } : {};
  }
}
