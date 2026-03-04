import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PhaseStatus, PhaseType, ProjectState } from '@prisma/client';
import { PhaseService } from './phase.service';

describe('PhaseService', () => {
  const prisma = {
    analysis: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    phase: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    project: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const milestoneService = {
    hasOpenMilestones: jest.fn(),
    hasMilestones: jest.fn(),
  };
  const approvalService = {
    hasPendingApprovalsForPhase: jest.fn(),
  };
  const accessPolicy = {
    assertCanMutateProject: jest.fn(),
  };

  const service = new PhaseService(
    prisma as any,
    milestoneService as any,
    approvalService as any,
    accessPolicy as any,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    accessPolicy.assertCanMutateProject.mockResolvedValue(undefined);
    milestoneService.hasMilestones.mockResolvedValue(true);
    prisma.$transaction.mockImplementation(async (arg: unknown) => {
      if (typeof arg === 'function') {
        return arg({
          phase: prisma.phase,
          project: prisma.project,
          analysis: prisma.analysis,
        });
      }
      return Promise.all(arg as Promise<unknown>[]);
    });
  });

  it('throws 404 when phase not found', async () => {
    prisma.phase.findUnique.mockResolvedValue(null);

    await expect(service.activate('ph1', 'u1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects activation when project is not ACTIVE', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.NOT_STARTED,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.DRAFT });

    await expect(service.activate('ph1', 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects activation when previous phase not completed', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph2',
      project_id: 'p1',
      phase_type: PhaseType.ANALYSIS,
      status: PhaseStatus.NOT_STARTED,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findFirst.mockResolvedValue({
      phase_id: 'ph1',
      status: PhaseStatus.ACTIVE,
    });
    prisma.phase.count.mockResolvedValue(0);

    await expect(service.activate('ph2', 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('activates phase when valid', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.NOT_STARTED,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.count.mockResolvedValue(0);
    prisma.phase.update.mockResolvedValue({ phase_id: 'ph1', status: PhaseStatus.ACTIVE });
    prisma.project.update.mockResolvedValue({ project_id: 'p1', phase: PhaseType.IDEA });

    await service.activate('ph1', 'u1');

    expect(prisma.phase.update).toHaveBeenCalledWith({
      where: { phase_id: 'ph1' },
      data: { status: PhaseStatus.ACTIVE, updated_by: 'u1' },
    });
    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: { phase: PhaseType.IDEA, updated_by: 'u1' },
    });
  });

  it('creates analysis when activating ANALYSIS and missing', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph2',
      project_id: 'p1',
      phase_type: PhaseType.ANALYSIS,
      status: PhaseStatus.NOT_STARTED,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findFirst.mockResolvedValue({
      phase_id: 'ph1',
      status: PhaseStatus.COMPLETED,
    });
    prisma.phase.count.mockResolvedValue(0);
    prisma.analysis.findUnique.mockResolvedValue(null);
    prisma.phase.update.mockResolvedValue({ phase_id: 'ph2', status: PhaseStatus.ACTIVE });
    prisma.project.update.mockResolvedValue({ project_id: 'p1', phase: PhaseType.ANALYSIS });
    prisma.analysis.create.mockResolvedValue({ analysis_id: 'a1', project_id: 'p1' });

    await service.activate('ph2', 'u1');

    expect(prisma.analysis.create).toHaveBeenCalledWith({
      data: {
        project_id: 'p1',
        requirements_summary: '',
        technical_analysis: '',
        risk_assessment: '',
        cost_time_estimates: '',
      },
    });
  });

  it('rejects activation when another active phase exists', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.NOT_STARTED,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.count.mockResolvedValue(1);

    await expect(service.activate('ph1', 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('blocks phase with reason', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.ACTIVE,
      notes: null,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.update.mockResolvedValue({ phase_id: 'ph1', status: PhaseStatus.BLOCKED });

    await service.block('ph1', 'blocked', 'u1');

    expect(prisma.phase.update).toHaveBeenCalledWith({
      where: { phase_id: 'ph1' },
      data: { status: PhaseStatus.BLOCKED, notes: '[BLOCK] blocked', updated_by: 'u1' },
    });
  });

  it('rejects block without reason', async () => {
    await expect(service.block('ph1', '', 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('unblocks phase from BLOCKED', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.BLOCKED,
      notes: '[BLOCK] blocked',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.update.mockResolvedValue({ phase_id: 'ph1', status: PhaseStatus.ACTIVE });

    await service.unblock('ph1', 'resolved', 'u1');

    expect(prisma.phase.update).toHaveBeenCalledWith({
      where: { phase_id: 'ph1' },
      data: { status: PhaseStatus.ACTIVE, notes: '[BLOCK] blocked\n[UNBLOCK] resolved', updated_by: 'u1' },
    });
  });

  it('rejects unblock without reason', async () => {
    await expect(service.unblock('ph1', '', 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects completion when milestones are open', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.ACTIVE,
      problem_statement: 'p',
      initial_idea: 'i',
      early_risks: 'r',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    milestoneService.hasOpenMilestones.mockResolvedValue(true);

    await expect(service.complete('ph1', undefined, 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects completion when approvals are pending', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.ACTIVE,
      problem_statement: 'p',
      initial_idea: 'i',
      early_risks: 'r',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    milestoneService.hasOpenMilestones.mockResolvedValue(false);
    approvalService.hasPendingApprovalsForPhase.mockResolvedValue(true);

    await expect(service.complete('ph1', undefined, 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects completion when required fields are missing', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.ACTIVE,
      problem_statement: null,
      initial_idea: 'i',
      early_risks: 'r',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    milestoneService.hasOpenMilestones.mockResolvedValue(false);
    approvalService.hasPendingApprovalsForPhase.mockResolvedValue(false);

    await expect(service.complete('ph1', undefined, 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects completion when ANALYSIS fields are missing', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph2',
      project_id: 'p1',
      phase_type: PhaseType.ANALYSIS,
      status: PhaseStatus.ACTIVE,
      requirements_summary: null,
      technical_analysis: 't',
      risk_assessment: 'r',
      cost_time_estimates: 'c',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    milestoneService.hasOpenMilestones.mockResolvedValue(false);
    approvalService.hasPendingApprovalsForPhase.mockResolvedValue(false);

    await expect(service.complete('ph2', undefined, 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('completes ANALYSIS phase when required fields exist', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph2',
      project_id: 'p1',
      phase_type: PhaseType.ANALYSIS,
      status: PhaseStatus.ACTIVE,
      requirements_summary: 'req',
      technical_analysis: 'tech',
      risk_assessment: 'risk',
      cost_time_estimates: 'cost',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    milestoneService.hasOpenMilestones.mockResolvedValue(false);
    approvalService.hasPendingApprovalsForPhase.mockResolvedValue(false);
    prisma.analysis.findUnique.mockResolvedValue({ analysis_id: 'a1', project_id: 'p1' });
    prisma.phase.update.mockResolvedValue({ phase_id: 'ph2', status: PhaseStatus.COMPLETED });

    await service.complete('ph2', undefined, 'u1');

    expect(prisma.phase.update).toHaveBeenCalledWith({
      where: { phase_id: 'ph2' },
      data: { status: PhaseStatus.COMPLETED, updated_by: 'u1' },
    });
  });

  it('completes phase when valid', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.ACTIVE,
      problem_statement: 'p',
      initial_idea: 'i',
      early_risks: 'r',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    milestoneService.hasOpenMilestones.mockResolvedValue(false);
    approvalService.hasPendingApprovalsForPhase.mockResolvedValue(false);
    prisma.phase.update.mockResolvedValue({ phase_id: 'ph1', status: PhaseStatus.COMPLETED });

    await service.complete('ph1', undefined, 'u1');

    expect(prisma.phase.update).toHaveBeenCalledWith({
      where: { phase_id: 'ph1' },
      data: { status: PhaseStatus.COMPLETED, updated_by: 'u1' },
    });
  });

  it('rejects PMV completion when no milestones exist', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph3',
      project_id: 'p1',
      phase_type: PhaseType.PMV,
      status: PhaseStatus.ACTIVE,
      scope_definition: 'scope',
      in_scope: 'in',
      out_of_scope: 'out',
      acceptance_criteria: 'criteria',
      pmv_deliverables: 'deliverables',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    milestoneService.hasMilestones.mockResolvedValue(false);

    await expect(service.complete('ph3', undefined, 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects idea update when phase is not IDEA', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph2',
      project_id: 'p1',
      phase_type: PhaseType.ANALYSIS,
    });

    await expect(
      service.updateIdeaFields('ph2', { problem_statement: 'p' }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects idea update when project is not in IDEA phase', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', phase: PhaseType.ANALYSIS });

    await expect(
      service.updateIdeaFields('ph1', { problem_statement: 'p' }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects idea update when project is ACTIVE but phase is not ACTIVE', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.NOT_STARTED,
    });
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      phase: PhaseType.IDEA,
      state: ProjectState.ACTIVE,
    });

    await expect(
      service.updateIdeaFields('ph1', { problem_statement: 'p' }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updates idea fields when project is in IDEA phase during DRAFT', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.NOT_STARTED,
    });
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      phase: PhaseType.IDEA,
      state: ProjectState.DRAFT,
    });
    prisma.phase.update.mockResolvedValue({ phase_id: 'ph1' });

    await service.updateIdeaFields('ph1', {
      problem_statement: 'p',
      initial_idea: 'i',
      early_risks: 'r',
    }, 'u1');

    expect(prisma.phase.update).toHaveBeenCalledWith({
      where: { phase_id: 'ph1' },
      data: {
        problem_statement: 'p',
        initial_idea: 'i',
        early_risks: 'r',
        updated_by: 'u1',
      },
    });
  });

  it('updates idea fields when project is in IDEA phase during ACTIVE and phase is ACTIVE', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.ACTIVE,
    });
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      phase: PhaseType.IDEA,
      state: ProjectState.ACTIVE,
    });
    prisma.phase.update.mockResolvedValue({ phase_id: 'ph1' });

    await service.updateIdeaFields('ph1', {
      problem_statement: 'p',
      initial_idea: 'i',
      early_risks: 'r',
    }, 'u1');

    expect(prisma.phase.update).toHaveBeenCalledWith({
      where: { phase_id: 'ph1' },
      data: {
        problem_statement: 'p',
        initial_idea: 'i',
        early_risks: 'r',
        updated_by: 'u1',
      },
    });
  });

  it('rejects idea update when project is not in DRAFT or ACTIVE', async () => {
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.ACTIVE,
    });
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      phase: PhaseType.IDEA,
      state: ProjectState.ON_HOLD,
    });

    await expect(
      service.updateIdeaFields('ph1', { problem_statement: 'p' }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

