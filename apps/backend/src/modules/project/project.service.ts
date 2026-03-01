import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AnalysisDecision,
  ApprovalStatus,
  ApprovalType,
  DurationUnit,
  PhaseStatus,
  PhaseType,
  ProjectState,
  UserRole,
} from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class ProjectService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async create(data: {
    name: string;
    description: string;
    client_id: string;
    owner_id: string;
    estimated_budget_amount?: number;
    estimated_budget_currency?: string;
    created_by?: string;
  }) {
    if (!data.name || !data.description || !data.client_id || !data.owner_id) {
      throw new BadRequestException('Missing required project fields');
    }

    const projectCode = await this.generateProjectCode();

    return this.prisma.project.create({
      data: {
        project_code: projectCode,
        name: data.name,
        description: data.description,
        client_id: data.client_id,
        owner_id: data.owner_id,
        estimated_budget_amount: data.estimated_budget_amount,
        estimated_budget_currency: data.estimated_budget_currency,
        state: ProjectState.DRAFT,
        phase: PhaseType.IDEA,
        created_by: data.created_by,
        phases: {
          createMany: {
            data: [
              { phase_type: PhaseType.IDEA, status: PhaseStatus.NOT_STARTED },
              { phase_type: PhaseType.ANALYSIS, status: PhaseStatus.NOT_STARTED },
              { phase_type: PhaseType.PMV, status: PhaseStatus.NOT_STARTED },
              { phase_type: PhaseType.BUILD, status: PhaseStatus.NOT_STARTED },
              { phase_type: PhaseType.SUPPORT, status: PhaseStatus.NOT_STARTED },
            ],
          },
        },
      },
      include: { phases: true },
    });
  }

  private async generateProjectCode() {
    const year = new Date().getFullYear();
    const prefix = `PRJ-${year}-`;

    const latest = await this.prisma.project.findFirst({
      where: { project_code: { startsWith: prefix } },
      orderBy: { project_code: 'desc' },
      select: { project_code: true },
    });

    if (!latest?.project_code) {
      return `${prefix}0001`;
    }

    const suffix = latest.project_code.slice(prefix.length);
    const nextNumber = Number.parseInt(suffix, 10) + 1;
    const padded = String(nextNumber).padStart(4, '0');

    return `${prefix}${padded}`;
  }

  async findAll(user: AuthUser) {
    const role = await this.accessPolicy.getReadRole(user);
    return this.prisma.project.findMany({
      where: role === UserRole.OWNER ? { owner_id: user.userId } : undefined,
    });
  }

  async findById(projectId: string, user: AuthUser) {
    await this.accessPolicy.assertCanReadProject(projectId, user);
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      include: {
        phases: {
          select: {
            phase_id: true,
            phase_type: true,
            status: true,
            problem_statement: true,
            initial_idea: true,
            early_risks: true,
            scope_definition: true,
            in_scope: true,
            out_of_scope: true,
            acceptance_criteria: true,
            pmv_deliverables: true,
            approved_scope: true,
            implementation_notes: true,
            change_log: true,
          },
        },
      },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return {
      ...project,
      phases: project.phases.map((phase) => ({
        id: phase.phase_id,
        code: phase.phase_type,
        status: phase.status,
        problem_statement: phase.problem_statement,
        initial_idea: phase.initial_idea,
        early_risks: phase.early_risks,
        scope_definition: phase.scope_definition,
        in_scope: phase.in_scope,
        out_of_scope: phase.out_of_scope,
        acceptance_criteria: phase.acceptance_criteria,
        pmv_deliverables: phase.pmv_deliverables,
        approved_scope: phase.approved_scope,
        implementation_notes: phase.implementation_notes,
        change_log: phase.change_log,
      })),
    };
  }

  async updatePlanning(
    projectId: string,
    user: { userId?: string; role?: UserRole },
    data: {
      expected_duration_value?: number;
      expected_duration_unit?: string;
      phase_start_date?: string | Date;
      estimated_budget_amount?: number;
      estimated_budget_currency?: string;
    },
  ) {
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { project_id: true, owner_id: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (user?.role !== UserRole.ADMIN && user?.role !== UserRole.OWNER) {
      throw new ForbiddenException('Forbidden');
    }

    const phase = await this.prisma.phase.findFirst({
      where: { project_id: projectId, phase_type: PhaseType.PMV },
      select: { status: true },
    });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    if (phase.status === PhaseStatus.COMPLETED) {
      throw new ConflictException('PMV phase is completed');
    }

    const updateData: {
      expected_duration_value?: number;
      expected_duration_unit?: DurationUnit;
      phase_start_date?: Date;
      estimated_budget_amount?: number;
      estimated_budget_currency?: string;
    } = {};

    if (data.expected_duration_value !== undefined) {
      if (typeof data.expected_duration_value !== 'number' || data.expected_duration_value <= 0) {
        throw new BadRequestException('expected_duration_value must be greater than 0');
      }
      updateData.expected_duration_value = data.expected_duration_value;
    }

    if (data.expected_duration_unit !== undefined) {
      if (typeof data.expected_duration_unit !== 'string') {
        throw new BadRequestException('expected_duration_unit must be a string');
      }
      const normalized = data.expected_duration_unit.trim().toLowerCase();
      if (normalized !== 'days' && normalized !== 'weeks') {
        throw new BadRequestException('expected_duration_unit must be days or weeks');
      }
      updateData.expected_duration_unit =
        normalized === 'days' ? DurationUnit.DAYS : DurationUnit.WEEKS;
    }

    if (data.phase_start_date !== undefined) {
      if (data.phase_start_date === null) {
        throw new BadRequestException('phase_start_date must be a valid date');
      }
      const parsed =
        data.phase_start_date instanceof Date
          ? data.phase_start_date
          : new Date(data.phase_start_date);
      if (Number.isNaN(parsed.getTime())) {
        throw new BadRequestException('phase_start_date must be a valid date');
      }
      updateData.phase_start_date = parsed;
    }

    if (data.estimated_budget_amount !== undefined) {
      if (typeof data.estimated_budget_amount !== 'number' || data.estimated_budget_amount < 0) {
        throw new BadRequestException('estimated_budget_amount must be 0 or greater');
      }
      updateData.estimated_budget_amount = data.estimated_budget_amount;
    }

    if (data.estimated_budget_currency !== undefined) {
      if (
        typeof data.estimated_budget_currency !== 'string' ||
        data.estimated_budget_currency.trim() === ''
      ) {
        throw new BadRequestException('estimated_budget_currency must be a string');
      }
      updateData.estimated_budget_currency = data.estimated_budget_currency;
    }

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException('No updatable fields provided');
    }

    await this.prisma.project.update({
      where: { project_id: projectId },
      data: updateData,
    });

    return this.findById(projectId, user);
  }

  async getPmvReadiness(projectId: string, user: AuthUser) {
    await this.accessPolicy.assertCanReadProject(projectId, user);
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      include: {
        idea: true,
        analysis: true,
        phases: true,
        approvals: true,
      },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const pmvPhase = project.phases.find((phase) => phase.phase_type === PhaseType.PMV);
    if (!pmvPhase) {
      throw new NotFoundException('PMV phase not found');
    }

    const ideaComplete =
      Boolean(project.idea?.description?.trim()) &&
      Boolean(pmvPhase.project_id) &&
      Boolean(
        project.phases.find((phase) => phase.phase_type === PhaseType.IDEA)?.problem_statement?.trim(),
      ) &&
      Boolean(
        project.phases.find((phase) => phase.phase_type === PhaseType.IDEA)?.initial_idea?.trim(),
      ) &&
      Boolean(
        project.phases.find((phase) => phase.phase_type === PhaseType.IDEA)?.early_risks?.trim(),
      );
    const analysisProceed = project.analysis?.decision === AnalysisDecision.PROCEED_TO_MVP;
    const hasScopeDefinition = Boolean(pmvPhase.scope_definition?.trim());
    const hasInScope = Boolean(pmvPhase.in_scope?.trim());
    const hasOutOfScope = Boolean(pmvPhase.out_of_scope?.trim());
    const hasAcceptanceCriteria = Boolean(pmvPhase.acceptance_criteria?.trim());
    const hasPmvDeliverables = Boolean(pmvPhase.pmv_deliverables?.trim());
    const hasRequestedApprovals = project.approvals.some(
      (approval) => approval.status === ApprovalStatus.REQUESTED,
    );

    let score = 0;
    if (ideaComplete) score += 10;
    if (analysisProceed) score += 20;
    if (hasScopeDefinition) score += 15;
    if (hasInScope) score += 10;
    if (hasOutOfScope) score += 10;
    if (hasAcceptanceCriteria) score += 15;
    if (hasPmvDeliverables) score += 10;
    if (!hasRequestedApprovals) score += 10;

    const missingItems: string[] = [];
    if (!ideaComplete) missingItems.push('Complete IDEA structured fields and description');
    if (!analysisProceed) missingItems.push('Set ANALYSIS decision to PROCEED_TO_MVP');
    if (!hasScopeDefinition) missingItems.push('PMV scope_definition');
    if (!hasInScope) missingItems.push('PMV in_scope');
    if (!hasOutOfScope) missingItems.push('PMV out_of_scope');
    if (!hasAcceptanceCriteria) missingItems.push('PMV acceptance_criteria');
    if (!hasPmvDeliverables) missingItems.push('PMV pmv_deliverables');
    if (hasRequestedApprovals) missingItems.push('Resolve approvals in REQUESTED state');

    const risks: string[] = [];
    if (!analysisProceed) risks.push('Project has no explicit proceed decision for PMV');
    if (!hasScopeDefinition || !hasInScope || !hasOutOfScope) {
      risks.push('PMV scope boundaries are incomplete');
    }
    if (hasRequestedApprovals) {
      risks.push('Pending approval decisions are blocking governance flow');
    }

    const suggestedNextActions: string[] = [];
    if (!hasScopeDefinition || !hasInScope || !hasOutOfScope || !hasAcceptanceCriteria || !hasPmvDeliverables) {
      suggestedNextActions.push('Complete PMV scope definition fields');
    }
    if (!analysisProceed) {
      suggestedNextActions.push('Update ANALYSIS outcome to PROCEED_TO_MVP before PMV progression');
    }
    if (hasRequestedApprovals) {
      suggestedNextActions.push('Request ADMIN decision for all REQUESTED approvals');
    }

    const approvedScope = project.approvals.some(
      (approval) =>
        approval.phase_id === pmvPhase.phase_id &&
        approval.approval_type === ApprovalType.SCOPE_APPROVAL &&
        approval.status === ApprovalStatus.APPROVED,
    );
    const approvedBudget = project.approvals.some(
      (approval) =>
        approval.phase_id === pmvPhase.phase_id &&
        approval.approval_type === ApprovalType.BUDGET_APPROVAL &&
        approval.status === ApprovalStatus.APPROVED,
    );
    const requestedScope = project.approvals.some(
      (approval) =>
        approval.phase_id === pmvPhase.phase_id &&
        approval.approval_type === ApprovalType.SCOPE_APPROVAL &&
        approval.status === ApprovalStatus.REQUESTED,
    );
    const requestedBudget = project.approvals.some(
      (approval) =>
        approval.phase_id === pmvPhase.phase_id &&
        approval.approval_type === ApprovalType.BUDGET_APPROVAL &&
        approval.status === ApprovalStatus.REQUESTED,
    );

    const coreScopeComplete =
      hasScopeDefinition && hasInScope && hasOutOfScope && hasAcceptanceCriteria && hasPmvDeliverables;

    const canRequestScopeApproval =
      project.phase === PhaseType.PMV &&
      pmvPhase.status === PhaseStatus.ACTIVE &&
      coreScopeComplete &&
      !requestedScope &&
      !approvedScope;

    const hasBudgetSetup =
      project.estimated_budget_amount !== null && Boolean(project.estimated_budget_currency?.trim());
    const canRequestBudgetApproval =
      project.phase === PhaseType.PMV &&
      pmvPhase.status === PhaseStatus.ACTIVE &&
      hasBudgetSetup &&
      !requestedBudget &&
      !approvedBudget;

    const canCompletePmv =
      project.phase === PhaseType.PMV &&
      pmvPhase.status === PhaseStatus.ACTIVE &&
      coreScopeComplete &&
      approvedScope &&
      approvedBudget &&
      !hasRequestedApprovals;

    return {
      score,
      missing_items: missingItems,
      risks,
      suggested_next_actions: suggestedNextActions,
      can_request_scope_approval: canRequestScopeApproval,
      can_request_budget_approval: canRequestBudgetApproval,
      can_complete_pmv: canCompletePmv,
    };
  }
}
