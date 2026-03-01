import { BadRequestException } from '@nestjs/common';
import { MilestoneStatus, PhaseStatus, PhaseType, ProjectState } from '@prisma/client';
import { MilestoneService } from './milestone.service';

describe('MilestoneService', () => {
  const prisma = {
    project: {
      findUnique: jest.fn(),
    },
    phase: {
      findUnique: jest.fn(),
    },
    milestone: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  const accessPolicy = {
    assertCanMutateProject: jest.fn(),
    assertCanReadProject: jest.fn(),
  };

  const service = new MilestoneService(prisma as any, accessPolicy as any);

  beforeEach(() => {
    jest.clearAllMocks();
    accessPolicy.assertCanMutateProject.mockResolvedValue(undefined);
    accessPolicy.assertCanReadProject.mockResolvedValue(undefined);
  });

  it('returns true when there are open milestones', async () => {
    prisma.milestone.count.mockResolvedValue(2);

    const result = await service.hasOpenMilestones('ph1');

    expect(result).toBe(true);
    expect(prisma.milestone.count).toHaveBeenCalledWith({
      where: { phase_id: 'ph1', status: { not: MilestoneStatus.COMPLETED } },
    });
  });

  it('returns false when all milestones are completed', async () => {
    prisma.milestone.count.mockResolvedValue(0);

    const result = await service.hasOpenMilestones('ph1');

    expect(result).toBe(false);
  });

  it('creates milestone when project and phase are active', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.ACTIVE,
    });
    prisma.milestone.create.mockResolvedValue({ milestone_id: 'm1' });

    await service.create({
      project_id: 'p1',
      phase_id: 'ph1',
      phase_type: PhaseType.IDEA,
      name: 'Milestone',
    }, 'u1');

    expect(prisma.milestone.create).toHaveBeenCalled();
  });

  it('completes milestone with evidence', async () => {
    prisma.milestone.findUnique.mockResolvedValue({
      milestone_id: 'm1',
      project_id: 'p1',
      phase_id: 'ph1',
      status: MilestoneStatus.PENDING,
      notes: 'evidence',
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findUnique.mockResolvedValue({ phase_id: 'ph1', status: PhaseStatus.ACTIVE });
    prisma.milestone.update.mockResolvedValue({ milestone_id: 'm1', status: MilestoneStatus.COMPLETED });

    await service.complete('m1', undefined, 'u1');

    expect(prisma.milestone.update).toHaveBeenCalled();
  });

  it('blocks milestone with reason', async () => {
    prisma.milestone.findUnique.mockResolvedValue({
      milestone_id: 'm1',
      project_id: 'p1',
      phase_id: 'ph1',
      status: MilestoneStatus.PENDING,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findUnique.mockResolvedValue({ phase_id: 'ph1', status: PhaseStatus.ACTIVE });
    prisma.milestone.update.mockResolvedValue({ milestone_id: 'm1', status: MilestoneStatus.BLOCKED });

    await service.block('m1', 'blocked', 'u1');

    expect(prisma.milestone.update).toHaveBeenCalledWith({
      where: { milestone_id: 'm1' },
      data: { status: MilestoneStatus.BLOCKED, blocked_reason: 'blocked', updated_by: 'u1' },
    });
  });

  it('unblocks milestone back to PENDING', async () => {
    prisma.milestone.findUnique.mockResolvedValue({
      milestone_id: 'm1',
      project_id: 'p1',
      phase_id: 'ph1',
      status: MilestoneStatus.BLOCKED,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findUnique.mockResolvedValue({ phase_id: 'ph1', status: PhaseStatus.ACTIVE });
    prisma.milestone.update.mockResolvedValue({ milestone_id: 'm1', status: MilestoneStatus.PENDING });

    await service.unblock('m1', 'u1');

    expect(prisma.milestone.update).toHaveBeenCalledWith({
      where: { milestone_id: 'm1' },
      data: { status: MilestoneStatus.PENDING, blocked_reason: null, updated_by: 'u1' },
    });
  });

  it('updates milestone when pending and project/phase are active', async () => {
    prisma.milestone.findUnique.mockResolvedValue({
      milestone_id: 'm1',
      project_id: 'p1',
      phase_id: 'ph1',
      phase_type: PhaseType.IDEA,
      status: MilestoneStatus.PENDING,
    });
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', state: ProjectState.ACTIVE });
    prisma.phase.findUnique.mockResolvedValue({
      phase_id: 'ph1',
      project_id: 'p1',
      phase_type: PhaseType.IDEA,
      status: PhaseStatus.ACTIVE,
    });
    prisma.milestone.update.mockResolvedValue({ milestone_id: 'm1' });

    await service.update('m1', { name: 'New name', notes: 'Notes' }, 'u1');

    expect(prisma.milestone.update).toHaveBeenCalledWith({
      where: { milestone_id: 'm1' },
      data: {
        name: 'New name',
        description: undefined,
        target_date: undefined,
        notes: 'Notes',
        phase_id: 'ph1',
        phase_type: PhaseType.IDEA,
        updated_by: 'u1',
      },
    });
  });

  it('rejects update when nothing to update', async () => {
    await expect(service.update('m1', {}, 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lists milestones by project', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1' });
    prisma.milestone.findMany.mockResolvedValue([{ milestone_id: 'm1' }]);

    const result = await service.listByProject('p1', { userId: 'owner-1', role: undefined });

    expect(result).toEqual([{ milestone_id: 'm1' }]);
    expect(prisma.milestone.findMany).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      orderBy: { created_at: 'asc' },
    });
  });

  it('rejects list when project id is missing', async () => {
    await expect(service.listByProject('', { userId: 'owner-1', role: undefined })).rejects.toBeInstanceOf(BadRequestException);
  });
});
