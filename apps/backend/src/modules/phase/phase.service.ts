import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, ApprovalType, AnalysisDecision, PhaseStatus, PhaseType, ProjectState } from '@prisma/client';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ApprovalService } from '../approval/approval.service';
import { MilestoneService } from '../milestone/milestone.service';

@Injectable()
export class PhaseService {
  private readonly phaseOrder: PhaseType[] = [
    PhaseType.IDEA,
    PhaseType.ANALYSIS,
    PhaseType.PMV,
    PhaseType.BUILD,
    PhaseType.SUPPORT,
  ];

  constructor(
    private readonly prisma: PrismaService,
    private readonly milestoneService: MilestoneService,
    private readonly approvalService: ApprovalService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async hasInitialPhase(projectId: string) {
    const count = await this.prisma.phase.count({
      where: {
        project_id: projectId,
        phase_type: { in: [PhaseType.IDEA, PhaseType.ANALYSIS] },
      },
    });
    return count > 0;
  }

  async isBuildPhaseCompleted(projectId: string) {
    const build = await this.prisma.phase.findFirst({
      where: { project_id: projectId, phase_type: PhaseType.BUILD },
    });
    return build?.status === PhaseStatus.COMPLETED;
  }

  async activate(phaseId: string, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    const phase = await this.prisma.phase.findUnique({ where: { phase_id: phaseId } });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    await this.accessPolicy.assertCanMutateProject(phase.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({ where: { project_id: phase.project_id } });
    if (!project || project.state !== ProjectState.ACTIVE) {
      throw new BadRequestException('Project is not Active');
    }

    if (phase.status !== PhaseStatus.NOT_STARTED) {
      throw new BadRequestException('Phase is not Not Started');
    }

    const phaseIndex = this.phaseOrder.indexOf(phase.phase_type);
    if (phaseIndex > 0) {
      const previousPhaseType = this.phaseOrder[phaseIndex - 1];
      const previousPhase = await this.prisma.phase.findFirst({
        where: { project_id: phase.project_id, phase_type: previousPhaseType },
      });
      if (!previousPhase || previousPhase.status !== PhaseStatus.COMPLETED) {
        throw new BadRequestException('Previous phase not completed');
      }
    }

    if (phase.phase_type === PhaseType.PMV) {
      const analysis = await this.prisma.analysis.findUnique({
        where: { project_id: phase.project_id },
        select: { decision: true },
      });
      if (!analysis || analysis.decision !== AnalysisDecision.PROCEED_TO_MVP) {
        throw new BadRequestException('PMV requires analysis decision PROCEED_TO_MVP');
      }

      const analysisPhase = await this.prisma.phase.findFirst({
        where: { project_id: phase.project_id, phase_type: PhaseType.ANALYSIS },
        select: { phase_id: true },
      });
      if (!analysisPhase) {
        throw new BadRequestException('Analysis phase not found');
      }

      const hasApprovedGoNoGo = await this.prisma.approval.count({
        where: {
          project_id: phase.project_id,
          phase_id: analysisPhase.phase_id,
          approval_type: ApprovalType.GO_NO_GO,
          status: ApprovalStatus.APPROVED,
        },
      });
      if (hasApprovedGoNoGo === 0) {
        throw new BadRequestException('PMV requires approved GO_NO_GO');
      }
    }

    const activeCount = await this.prisma.phase.count({
      where: { project_id: phase.project_id, status: PhaseStatus.ACTIVE },
    });
    if (activeCount > 0) {
      throw new BadRequestException('Another active phase exists');
    }

    const updatedPhase = await this.prisma.$transaction(async (tx) => {
      const nextPhase = await tx.phase.update({
        where: { phase_id: phaseId },
        data: { status: PhaseStatus.ACTIVE, ...this.actorUpdate(actorId) },
      });
      await tx.project.update({
        where: { project_id: phase.project_id },
        data: { phase: phase.phase_type, ...this.actorUpdate(actorId) },
      });

      if (phase.phase_type === PhaseType.ANALYSIS) {
        const existing = await tx.analysis.findUnique({
          where: { project_id: phase.project_id },
        });
        if (!existing) {
          await tx.analysis.create({
            data: {
              project_id: phase.project_id,
              requirements_summary: '',
              technical_analysis: '',
              risk_assessment: '',
              cost_time_estimates: '',
            },
          });
        }
      }

      return nextPhase;
    });

    return updatedPhase;
  }

  async block(phaseId: string, reason: string, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    if (!reason) {
      throw new BadRequestException('Block reason required');
    }

    const phase = await this.prisma.phase.findUnique({ where: { phase_id: phaseId } });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    await this.accessPolicy.assertCanMutateProject(phase.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({ where: { project_id: phase.project_id } });
    if (!project || project.state !== ProjectState.ACTIVE) {
      throw new BadRequestException('Project is not Active');
    }

    if (phase.status !== PhaseStatus.ACTIVE) {
      throw new BadRequestException('Phase is not Active');
    }

    const notes = phase.notes ? `${phase.notes}\n[BLOCK] ${reason}` : `[BLOCK] ${reason}`;

    return this.prisma.phase.update({
      where: { phase_id: phaseId },
      data: { status: PhaseStatus.BLOCKED, notes, ...this.actorUpdate(actorId) },
    });
  }

  async unblock(phaseId: string, reason: string | undefined, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    if (!reason) {
      throw new BadRequestException('Unblock reason required');
    }

    const phase = await this.prisma.phase.findUnique({ where: { phase_id: phaseId } });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    await this.accessPolicy.assertCanMutateProject(phase.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({ where: { project_id: phase.project_id } });
    if (!project || project.state !== ProjectState.ACTIVE) {
      throw new BadRequestException('Project is not Active');
    }

    if (phase.status !== PhaseStatus.BLOCKED) {
      throw new BadRequestException('Phase is not Blocked');
    }

    const notes = phase.notes ? `${phase.notes}\n[UNBLOCK] ${reason}` : `[UNBLOCK] ${reason}`;

    return this.prisma.phase.update({
      where: { phase_id: phaseId },
      data: { status: PhaseStatus.ACTIVE, notes, ...this.actorUpdate(actorId) },
    });
  }

  async complete(phaseId: string, completionNotes: string | undefined, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    const phase = await this.prisma.phase.findUnique({ where: { phase_id: phaseId } });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    await this.accessPolicy.assertCanMutateProject(phase.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({ where: { project_id: phase.project_id } });
    if (!project || project.state !== ProjectState.ACTIVE) {
      throw new BadRequestException('Project is not Active');
    }

    if (phase.status !== PhaseStatus.ACTIVE) {
      throw new BadRequestException('Phase is not Active');
    }

    const hasOpenMilestones = await this.milestoneService.hasOpenMilestones(phase.phase_id);
    if (hasOpenMilestones) {
      throw new BadRequestException('Open milestones exist');
    }

    const hasPendingApprovals = await this.approvalService.hasPendingApprovalsForPhase(
      phase.phase_id,
    );
    if (hasPendingApprovals) {
      throw new BadRequestException('Pending approvals exist');
    }

    if (phase.phase_type === PhaseType.ANALYSIS) {
      const analysis = await this.prisma.analysis.findUnique({
        where: { project_id: phase.project_id },
      });
      if (!analysis) {
        throw new BadRequestException('Analysis not found');
      }
    }

    if (phase.phase_type === PhaseType.PMV) {
      const [scopeApproval, budgetApproval] = await Promise.all([
        this.prisma.approval.count({
          where: {
            project_id: phase.project_id,
            phase_id: phase.phase_id,
            approval_type: ApprovalType.SCOPE_APPROVAL,
            status: ApprovalStatus.APPROVED,
          },
        }),
        this.prisma.approval.count({
          where: {
            project_id: phase.project_id,
            phase_id: phase.phase_id,
            approval_type: ApprovalType.BUDGET_APPROVAL,
            status: ApprovalStatus.APPROVED,
          },
        }),
      ]);

      if (scopeApproval === 0 || budgetApproval === 0) {
        throw new BadRequestException('PMV requires approved scope and budget approvals');
      }
    }

    if (phase.phase_type === PhaseType.BUILD) {
      const hasApprovedFinalDelivery = await this.prisma.approval.count({
        where: {
          project_id: phase.project_id,
          phase_id: phase.phase_id,
          approval_type: ApprovalType.FINAL_DELIVERY_APPROVAL,
          status: ApprovalStatus.APPROVED,
        },
      });
      if (hasApprovedFinalDelivery === 0) {
        throw new BadRequestException('BUILD requires approved FINAL_DELIVERY_APPROVAL');
      }
    }

    this.ensureRequiredFields(phase);

    const notes = completionNotes?.trim()
      ? phase.notes
        ? `${phase.notes}\n[COMPLETE] ${completionNotes.trim()}`
        : `[COMPLETE] ${completionNotes.trim()}`
      : phase.notes;

    return this.prisma.phase.update({
      where: { phase_id: phaseId },
      data: { status: PhaseStatus.COMPLETED, notes, ...this.actorUpdate(actorId) },
    });
  }

  async updatePhaseFields(
    phaseId: string,
    data: {
      problem_statement?: string;
      initial_idea?: string;
      early_risks?: string;
      scope_definition?: string;
      in_scope?: string;
      out_of_scope?: string;
      acceptance_criteria?: string;
      pmv_deliverables?: string;
      approved_scope?: string;
      implementation_notes?: string;
      change_log?: string;
    },
    actorId: string,
  ) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    const isIdeaUpdate =
      data.problem_statement !== undefined ||
      data.initial_idea !== undefined ||
      data.early_risks !== undefined;
    const isPmvUpdate =
      data.scope_definition !== undefined ||
      data.in_scope !== undefined ||
      data.out_of_scope !== undefined ||
      data.acceptance_criteria !== undefined ||
      data.pmv_deliverables !== undefined;
    const isBuildUpdate =
      data.approved_scope !== undefined ||
      data.implementation_notes !== undefined ||
      data.change_log !== undefined;

    if (!isIdeaUpdate && !isPmvUpdate && !isBuildUpdate) {
      throw new BadRequestException('Nothing to update');
    }

    const phase = await this.prisma.phase.findUnique({ where: { phase_id: phaseId } });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    await this.accessPolicy.assertCanMutateProject(phase.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({ where: { project_id: phase.project_id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (project.state !== ProjectState.ACTIVE && project.state !== ProjectState.DRAFT) {
      throw new BadRequestException('Phase fields are read-only outside DRAFT or ACTIVE');
    }

    if (phase.phase_type === PhaseType.IDEA) {
      if (project.phase !== PhaseType.IDEA) {
        throw new BadRequestException('Idea fields are read-only outside IDEA phase');
      }

      if (project.state === ProjectState.ACTIVE && phase.status !== PhaseStatus.ACTIVE) {
        throw new BadRequestException('Idea fields are read-only outside ACTIVE phase');
      }

      return this.prisma.phase.update({
        where: { phase_id: phaseId },
        data: {
          problem_statement: data.problem_statement,
          initial_idea: data.initial_idea,
          early_risks: data.early_risks,
          ...this.actorUpdate(actorId),
        },
      });
    }

    if (phase.phase_type === PhaseType.PMV) {
      if (project.phase !== PhaseType.PMV) {
        throw new BadRequestException('PMV fields are read-only outside PMV phase');
      }
      if (project.state === ProjectState.ACTIVE && phase.status !== PhaseStatus.ACTIVE) {
        throw new BadRequestException('PMV fields are read-only outside ACTIVE phase');
      }

      return this.prisma.phase.update({
        where: { phase_id: phaseId },
        data: {
          scope_definition: data.scope_definition,
          in_scope: data.in_scope,
          out_of_scope: data.out_of_scope,
          acceptance_criteria: data.acceptance_criteria,
          pmv_deliverables: data.pmv_deliverables,
          ...this.actorUpdate(actorId),
        },
      });
    }

    if (phase.phase_type === PhaseType.BUILD) {
      if (project.phase !== PhaseType.BUILD) {
        throw new BadRequestException('BUILD fields are read-only outside BUILD phase');
      }
      if (project.state === ProjectState.ACTIVE && phase.status !== PhaseStatus.ACTIVE) {
        throw new BadRequestException('BUILD fields are read-only outside ACTIVE phase');
      }

      return this.prisma.phase.update({
        where: { phase_id: phaseId },
        data: {
          approved_scope: data.approved_scope,
          implementation_notes: data.implementation_notes,
          change_log: data.change_log,
          ...this.actorUpdate(actorId),
        },
      });
    }

    throw new BadRequestException('Unsupported phase field update');
  }

  private ensureRequiredFields(phase: {
    phase_type: PhaseType;
    problem_statement: string | null;
    initial_idea: string | null;
    early_risks: string | null;
    requirements_summary: string | null;
    technical_analysis: string | null;
    risk_assessment: string | null;
    cost_time_estimates: string | null;
    scope_definition: string | null;
    in_scope: string | null;
    out_of_scope: string | null;
    acceptance_criteria: string | null;
    pmv_deliverables: string | null;
    approved_scope: string | null;
    implementation_notes: string | null;
    change_log: string | null;
    closure_criteria: string | null;
  }) {
    if (phase.phase_type === PhaseType.IDEA) {
      this.requireFields(phase, ['problem_statement', 'initial_idea', 'early_risks']);
    }

    if (phase.phase_type === PhaseType.PMV) {
      this.requireFields(phase, [
        'scope_definition',
        'in_scope',
        'out_of_scope',
        'acceptance_criteria',
        'pmv_deliverables',
      ]);
    }

    if (phase.phase_type === PhaseType.BUILD) {
      this.requireFields(phase, ['approved_scope', 'implementation_notes', 'change_log']);
    }

    if (phase.phase_type === PhaseType.SUPPORT) {
      this.requireFields(phase, ['closure_criteria']);
    }
  }

  private requireFields(
    phase: Record<string, string | null>,
    fields: string[],
  ) {
    for (const field of fields) {
      const value = phase[field];
      if (!value) {
        throw new BadRequestException(`Missing required field: ${field}`);
      }
    }
  }

  async updateIdeaFields(
    phaseId: string,
    data: {
      problem_statement?: string;
      initial_idea?: string;
      early_risks?: string;
    },
    actorId: string,
  ) {
    return this.updatePhaseFields(phaseId, data, actorId);
  }

  private actorUpdate(actorId?: string): { updated_by?: string } {
    return actorId ? { updated_by: actorId } : {};
  }
}

