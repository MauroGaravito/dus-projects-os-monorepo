import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PhaseStatus, PhaseType, ProjectState } from '@prisma/client';
import { ProjectFlowService } from './project-flow.service';

describe('ProjectFlowService', () => {
  const prisma = {
    project: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    phase: {
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const phaseService = {
    hasInitialPhase: jest.fn(),
    isBuildPhaseCompleted: jest.fn(),
  };
  const approvalService = {
    hasPendingApprovals: jest.fn(),
  };
  const accessPolicy = {
    assertCanMutateProject: jest.fn(),
  };

  const service = new ProjectFlowService(
    prisma as any,
    phaseService as any,
    approvalService as any,
    accessPolicy as any,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    accessPolicy.assertCanMutateProject.mockResolvedValue(undefined);
    prisma.$transaction.mockImplementation(async (arg: unknown) => {
      if (typeof arg === 'function') {
        return arg({
          project: prisma.project,
          phase: prisma.phase,
        });
      }
      return Promise.all(arg as Promise<unknown>[]);
    });
  });

  it('throws 404 when project does not exist', async () => {
    prisma.project.findUnique.mockResolvedValue(null);

    await expect(service.transition('p1', 'activate', undefined, 'u1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('fails when actor is missing', async () => {
    await expect(service.transition('p1', 'activate', undefined, '')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects invalid transition', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.CLOSED });

    await expect(service.transition('p1', 'cancel', 'reason', 'u1')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('activates project from DRAFT', async () => {
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      state: ProjectState.DRAFT,
      project_code: 'PRJ-2026-0001',
      name: 'Project',
      owner_id: 'u1',
    });
    phaseService.hasInitialPhase.mockResolvedValue(true);
    prisma.project.update.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.project.findUnique.mockResolvedValueOnce({
      project_id: 'p1',
      state: ProjectState.DRAFT,
      project_code: 'PRJ-2026-0001',
      name: 'Project',
      owner_id: 'u1',
    });
    prisma.project.findUnique.mockResolvedValueOnce({
      project_id: 'p1',
      state: ProjectState.ACTIVE,
      phase: PhaseType.IDEA,
    });

    await service.transition('p1', 'activate', undefined, 'u1');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: { state: ProjectState.ACTIVE, phase: PhaseType.IDEA, is_standby: false, updated_by: 'u1' },
    });
    expect(prisma.phase.updateMany).toHaveBeenCalledWith({
      where: {
        project_id: 'p1',
        phase_type: PhaseType.IDEA,
        status: PhaseStatus.NOT_STARTED,
      },
      data: { status: PhaseStatus.ACTIVE, updated_by: 'u1' },
    });
  });

  it('fails activation if identity is incomplete', async () => {
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      state: ProjectState.DRAFT,
      project_code: null,
      name: 'Project',
      owner_id: 'u1',
    });

    await expect(service.transition('p1', 'activate', undefined, 'u1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('holds project with reason', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.project.update.mockResolvedValue({ project_id: 'p1', state: ProjectState.ON_HOLD });

    await service.transition('p1', 'hold', 'pause', 'u1');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: { state: ProjectState.ON_HOLD, is_standby: true, updated_by: 'u1' },
    });
  });

  it('rejects hold without reason', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });

    await expect(service.transition('p1', 'hold', undefined, 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('resumes project from ON_HOLD', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ON_HOLD });
    prisma.project.update.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });

    await service.transition('p1', 'resume', undefined, 'u1');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: { state: ProjectState.ACTIVE, is_standby: false, updated_by: 'u1' },
    });
  });

  it('cancels project with reason', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.project.update.mockResolvedValue({ project_id: 'p1', state: ProjectState.CANCELLED });

    await service.transition('p1', 'cancel', 'cancel', 'u1');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: {
        state: ProjectState.CANCELLED,
        is_cancelled: true,
        cancelled_reason: 'cancel',
        updated_by: 'u1',
      },
    });
  });

  it('closes project only when build completed and no pending approvals', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    phaseService.isBuildPhaseCompleted.mockResolvedValue(true);
    approvalService.hasPendingApprovals.mockResolvedValue(false);
    prisma.project.update.mockResolvedValue({ project_id: 'p1', state: ProjectState.CLOSED });

    await service.transition('p1', 'close', 'done', 'u1');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: {
        state: ProjectState.CLOSED,
        is_closed: true,
        closed_reason: 'done',
        updated_by: 'u1',
      },
    });
  });

  it('rejects close when approvals are pending', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    phaseService.isBuildPhaseCompleted.mockResolvedValue(true);
    approvalService.hasPendingApprovals.mockResolvedValue(true);

    await expect(service.transition('p1', 'close', 'done', 'u1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
