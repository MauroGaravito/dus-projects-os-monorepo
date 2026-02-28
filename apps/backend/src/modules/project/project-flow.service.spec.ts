import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ProjectState } from '@prisma/client';
import { ProjectFlowService } from './project-flow.service';

describe('ProjectFlowService', () => {
  const prisma = {
    project: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  const phaseService = {
    hasInitialPhase: jest.fn(),
    isBuildPhaseCompleted: jest.fn(),
  };
  const approvalService = {
    hasPendingApprovals: jest.fn(),
  };

  const service = new ProjectFlowService(
    prisma as any,
    phaseService as any,
    approvalService as any,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('throws 404 when project does not exist', async () => {
    prisma.project.findUnique.mockResolvedValue(null);

    await expect(service.transition('p1', 'activate')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects invalid transition', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.CLOSED });

    await expect(service.transition('p1', 'cancel', 'reason')).rejects.toBeInstanceOf(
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

    await service.transition('p1', 'activate');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: { state: ProjectState.ACTIVE, is_standby: false },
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

    await expect(service.transition('p1', 'activate')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('holds project with reason', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.project.update.mockResolvedValue({ project_id: 'p1', state: ProjectState.ON_HOLD });

    await service.transition('p1', 'hold', 'pause');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: { state: ProjectState.ON_HOLD, is_standby: true },
    });
  });

  it('rejects hold without reason', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });

    await expect(service.transition('p1', 'hold')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('resumes project from ON_HOLD', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ON_HOLD });
    prisma.project.update.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });

    await service.transition('p1', 'resume');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: { state: ProjectState.ACTIVE, is_standby: false },
    });
  });

  it('cancels project with reason', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.project.update.mockResolvedValue({ project_id: 'p1', state: ProjectState.CANCELLED });

    await service.transition('p1', 'cancel', 'cancel');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: {
        state: ProjectState.CANCELLED,
        is_cancelled: true,
        cancelled_reason: 'cancel',
      },
    });
  });

  it('closes project only when build completed and no pending approvals', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    phaseService.isBuildPhaseCompleted.mockResolvedValue(true);
    approvalService.hasPendingApprovals.mockResolvedValue(false);
    prisma.project.update.mockResolvedValue({ project_id: 'p1', state: ProjectState.CLOSED });

    await service.transition('p1', 'close', 'done');

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: {
        state: ProjectState.CLOSED,
        is_closed: true,
        closed_reason: 'done',
      },
    });
  });

  it('rejects close when approvals are pending', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    phaseService.isBuildPhaseCompleted.mockResolvedValue(true);
    approvalService.hasPendingApprovals.mockResolvedValue(true);

    await expect(service.transition('p1', 'close', 'done')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
