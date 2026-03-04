import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MilestoneStatus, PhaseStatus, PhaseType, ProjectState } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class MilestoneService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async create(data: {
    project_id: string;
    phase_id: string;
    phase_type: PhaseType;
    name: string;
    description?: string;
    target_date?: Date;
    notes?: string;
  }, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    await this.accessPolicy.assertCanMutateProject(data.project_id, { userId: actorId });
    if (!data.project_id || !data.phase_id || !data.phase_type || !data.name) {
      throw new BadRequestException('Missing required milestone fields');
    }

    const project = await this.prisma.project.findUnique({ where: { project_id: data.project_id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.state !== ProjectState.ACTIVE) {
      throw new BadRequestException('Project is not Active');
    }

    const phase = await this.prisma.phase.findUnique({ where: { phase_id: data.phase_id } });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    if (phase.project_id !== data.project_id) {
      throw new BadRequestException('Phase not found for project');
    }
    if (phase.phase_type !== data.phase_type) {
      throw new BadRequestException('Phase type mismatch');
    }
    if (phase.status !== PhaseStatus.ACTIVE) {
      throw new BadRequestException('Phase is not Active');
    }

    return this.prisma.milestone.create({
      data: {
        project_id: data.project_id,
        phase_id: data.phase_id,
        phase_type: data.phase_type,
        name: data.name,
        description: data.description,
        target_date: data.target_date,
        notes: data.notes,
        status: MilestoneStatus.PENDING,
        created_by: actorId,
        updated_by: actorId,
      },
    });
  }

  async complete(milestoneId: string, notes: string | undefined, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    const milestone = await this.prisma.milestone.findUnique({
      where: { milestone_id: milestoneId },
    });
    if (!milestone) {
      throw new NotFoundException('Milestone not found');
    }
    await this.accessPolicy.assertCanMutateProject(milestone.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({ where: { project_id: milestone.project_id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.state !== ProjectState.ACTIVE) {
      throw new BadRequestException('Project is not Active');
    }

    const phase = await this.prisma.phase.findUnique({ where: { phase_id: milestone.phase_id } });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    if (phase.status !== PhaseStatus.ACTIVE) {
      throw new BadRequestException('Phase is not Active');
    }

    if (milestone.status !== MilestoneStatus.PENDING) {
      throw new BadRequestException('Milestone is not Pending');
    }

    const finalNotes = notes ?? milestone.notes;
    if (!finalNotes) {
      throw new BadRequestException('Completion evidence required');
    }

    return this.prisma.milestone.update({
      where: { milestone_id: milestoneId },
      data: {
        status: MilestoneStatus.COMPLETED,
        completed_at: new Date(),
        notes: finalNotes,
        updated_by: actorId,
      },
    });
  }

  async block(milestoneId: string, reason: string, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    if (!reason) {
      throw new BadRequestException('Block reason required');
    }

    const milestone = await this.prisma.milestone.findUnique({
      where: { milestone_id: milestoneId },
    });
    if (!milestone) {
      throw new NotFoundException('Milestone not found');
    }
    await this.accessPolicy.assertCanMutateProject(milestone.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({ where: { project_id: milestone.project_id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.state !== ProjectState.ACTIVE) {
      throw new BadRequestException('Project is not Active');
    }

    const phase = await this.prisma.phase.findUnique({ where: { phase_id: milestone.phase_id } });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    if (phase.status !== PhaseStatus.ACTIVE) {
      throw new BadRequestException('Phase is not Active');
    }

    if (milestone.status !== MilestoneStatus.PENDING) {
      throw new BadRequestException('Milestone is not Pending');
    }

    return this.prisma.milestone.update({
      where: { milestone_id: milestoneId },
      data: {
        status: MilestoneStatus.BLOCKED,
        blocked_reason: reason,
        updated_by: actorId,
      },
    });
  }

  async unblock(milestoneId: string, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    const milestone = await this.prisma.milestone.findUnique({
      where: { milestone_id: milestoneId },
    });
    if (!milestone) {
      throw new NotFoundException('Milestone not found');
    }
    await this.accessPolicy.assertCanMutateProject(milestone.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({ where: { project_id: milestone.project_id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.state !== ProjectState.ACTIVE) {
      throw new BadRequestException('Project is not Active');
    }

    const phase = await this.prisma.phase.findUnique({ where: { phase_id: milestone.phase_id } });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    if (phase.status !== PhaseStatus.ACTIVE) {
      throw new BadRequestException('Phase is not Active');
    }

    if (milestone.status !== MilestoneStatus.BLOCKED) {
      throw new BadRequestException('Milestone is not Blocked');
    }

    return this.prisma.milestone.update({
      where: { milestone_id: milestoneId },
      data: {
        status: MilestoneStatus.PENDING,
        blocked_reason: null,
        updated_by: actorId,
      },
    });
  }

  async update(
    milestoneId: string,
    data: {
      name?: string;
      description?: string;
      target_date?: Date;
      notes?: string;
      phase_id?: string;
    },
    actorId: string,
  ) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    if (
      data.name === undefined &&
      data.description === undefined &&
      data.target_date === undefined &&
      data.notes === undefined &&
      data.phase_id === undefined
    ) {
      throw new BadRequestException('Nothing to update');
    }

    const milestone = await this.prisma.milestone.findUnique({
      where: { milestone_id: milestoneId },
    });
    if (!milestone) {
      throw new NotFoundException('Milestone not found');
    }
    await this.accessPolicy.assertCanMutateProject(milestone.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({ where: { project_id: milestone.project_id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.state !== ProjectState.ACTIVE) {
      throw new BadRequestException('Project is not Active');
    }

    if (milestone.status !== MilestoneStatus.PENDING) {
      throw new BadRequestException('Milestone is not Pending');
    }

    let nextPhaseId = milestone.phase_id;
    let nextPhaseType = milestone.phase_type;
    if (data.phase_id && data.phase_id !== milestone.phase_id) {
      const phase = await this.prisma.phase.findUnique({ where: { phase_id: data.phase_id } });
      if (!phase) {
        throw new NotFoundException('Phase not found');
      }
      if (phase.project_id !== milestone.project_id) {
        throw new BadRequestException('Phase not found for project');
      }
      if (phase.status !== PhaseStatus.ACTIVE) {
        throw new BadRequestException('Phase is not Active');
      }
      nextPhaseId = phase.phase_id;
      nextPhaseType = phase.phase_type;
    } else {
      const phase = await this.prisma.phase.findUnique({ where: { phase_id: milestone.phase_id } });
      if (!phase) {
        throw new NotFoundException('Phase not found');
      }
      if (phase.status !== PhaseStatus.ACTIVE) {
        throw new BadRequestException('Phase is not Active');
      }
    }

    return this.prisma.milestone.update({
      where: { milestone_id: milestoneId },
      data: {
        name: data.name,
        description: data.description,
        target_date: data.target_date,
        notes: data.notes,
        phase_id: nextPhaseId,
        phase_type: nextPhaseType,
        updated_by: actorId,
      },
    });
  }

  async listByProject(projectId: string, user: AuthUser) {
    if (!projectId) {
      throw new BadRequestException('Project id is required');
    }
    await this.accessPolicy.assertCanReadProject(projectId, user);

    const project = await this.prisma.project.findUnique({ where: { project_id: projectId } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return this.prisma.milestone.findMany({
      where: { project_id: projectId },
      orderBy: { created_at: 'asc' },
    });
  }

  async hasOpenMilestones(phaseId: string) {
    const count = await this.prisma.milestone.count({
      where: {
        phase_id: phaseId,
        status: { not: MilestoneStatus.COMPLETED },
      },
    });
    return count > 0;
  }

  async hasMilestones(phaseId: string) {
    const count = await this.prisma.milestone.count({
      where: { phase_id: phaseId },
    });
    return count > 0;
  }
}
