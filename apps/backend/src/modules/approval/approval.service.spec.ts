import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, ApprovalType, PhaseStatus, PhaseType, ProjectState, UserRole } from '@prisma/client';
import { ApprovalService } from './approval.service';

describe('ApprovalService', () => {
  const prisma = {
    project: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    phase: {
      findUnique: jest.fn(),
    },
    approval: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
  };
  const accessPolicy = {
    assertCanMutateProject: jest.fn(),
  };

  const service = new ApprovalService(prisma as any, accessPolicy as any);

  beforeEach(() => {
    jest.clearAllMocks();
    accessPolicy.assertCanMutateProject.mockResolvedValue(undefined);
    prisma.user.findUnique.mockResolvedValue({ role: UserRole.ADMIN, is_active: true });
  });

  it('rejects create when project is closed', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.CLOSED });

    await expect(
      service.create({ project_id: 'p1', phase_id: 'ph1', approval_type: ApprovalType.GO_NO_GO }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects create when phase not found', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findUnique.mockResolvedValue(null);

    await expect(
      service.create({ project_id: 'p1', phase_id: 'ph1', approval_type: ApprovalType.GO_NO_GO }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects create when approval type does not match phase', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.PMV,
      status: PhaseStatus.ACTIVE,
    });

    await expect(
      service.create({ project_id: 'p1', phase_id: 'ph1', approval_type: ApprovalType.GO_NO_GO }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects create when active approval exists', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.ANALYSIS,
      status: PhaseStatus.ACTIVE,
    });
    prisma.approval.findFirst.mockResolvedValue({ approval_id: 'a1' });

    await expect(
      service.create({ project_id: 'p1', phase_id: 'ph1', approval_type: ApprovalType.GO_NO_GO }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects request when approval not found', async () => {
    prisma.approval.findUnique.mockResolvedValue(null);

    await expect(
      service.request('a1', { request_summary: 'x', snapshot_data: {} }, 'u1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects request when missing fields', async () => {
    prisma.approval.findUnique.mockResolvedValue({ approval_id: 'a1', status: ApprovalStatus.DRAFT });

    await expect(
      service.request('a1', { request_summary: '', snapshot_data: null as any }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects request when request_summary is not a string', async () => {
    prisma.approval.findUnique.mockResolvedValue({ approval_id: 'a1', status: ApprovalStatus.DRAFT });

    await expect(
      service.request('a1', { request_summary: { text: 'x' } as any, snapshot_data: {} }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects request when snapshot_data is not an object', async () => {
    prisma.approval.findUnique.mockResolvedValue({ approval_id: 'a1', status: ApprovalStatus.DRAFT });

    await expect(
      service.request('a1', { request_summary: 'ok', snapshot_data: 'not-json' as any }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('requests approval on the same approval_id with normalized payload', async () => {
    prisma.approval.findUnique.mockResolvedValue({
      approval_id: 'a1',
      status: ApprovalStatus.DRAFT,
      project_id: 'p1',
      requested_by: null,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.approval.update.mockResolvedValue({ approval_id: 'a1', status: ApprovalStatus.REQUESTED });

    await service.request('a1', { request_summary: '  summary  ', snapshot_data: { x: 1 } }, 'u1');

    expect(prisma.approval.update).toHaveBeenCalledWith({
      where: { approval_id: 'a1' },
      data: expect.objectContaining({
        status: ApprovalStatus.REQUESTED,
        request_summary: 'summary',
        snapshot_data: { x: 1 },
      }),
    });
  });

  it('approves when requested', async () => {
    prisma.approval.findUnique.mockResolvedValue({
      approval_id: 'a1',
      status: ApprovalStatus.REQUESTED,
      project_id: 'p1',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.approval.update.mockResolvedValue({ approval_id: 'a1', status: ApprovalStatus.APPROVED });

    await service.approve('a1', { decided_by: 'spoof-user' }, 'u1');

    expect(prisma.approval.update).toHaveBeenCalledWith({
      where: { approval_id: 'a1' },
      data: expect.objectContaining({
        decided_by: 'u1',
        status: ApprovalStatus.APPROVED,
      }),
    });
  });

  it('ignores decided_by from payload and uses authenticated actor', async () => {
    prisma.approval.findUnique.mockResolvedValue({
      approval_id: 'a1',
      status: ApprovalStatus.REQUESTED,
      project_id: 'p1',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.approval.update.mockResolvedValue({ approval_id: 'a1', status: ApprovalStatus.APPROVED });

    await service.approve('a1', { decided_by: 'spoofed-user', decision_comment: 'ok' }, 'jwt-user');

    expect(prisma.approval.update).toHaveBeenCalledWith({
      where: { approval_id: 'a1' },
      data: expect.objectContaining({
        decided_by: 'jwt-user',
        decision_comment: 'ok',
      }),
    });
  });

  it('cancels from DRAFT', async () => {
    prisma.approval.findUnique.mockResolvedValue({
      approval_id: 'a1',
      status: ApprovalStatus.DRAFT,
      project_id: 'p1',
      request_notes: null,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.approval.update.mockResolvedValue({ approval_id: 'a1', status: ApprovalStatus.CANCELLED });

    await service.cancel('a1', { reason: 'not needed' }, 'u1');

    expect(prisma.approval.update).toHaveBeenCalledWith({
      where: { approval_id: 'a1' },
      data: {
        status: ApprovalStatus.CANCELLED,
        request_notes: 'CANCEL: not needed',
      },
    });
  });

  it('rejects create when phase is completed', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.ANALYSIS,
      status: PhaseStatus.COMPLETED,
    });

    await expect(
      service.create({ project_id: 'p1', phase_id: 'ph1', approval_type: ApprovalType.GO_NO_GO }, 'u1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
