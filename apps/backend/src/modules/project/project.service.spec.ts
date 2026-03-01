import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { DurationUnit, PhaseStatus, UserRole } from '@prisma/client';
import { ProjectService } from './project.service';

describe('ProjectService updatePlanning', () => {
  const prisma = {
    project: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    phase: {
      findFirst: jest.fn(),
    },
  };
  const accessPolicy = {
    getReadRole: jest.fn(),
    assertCanReadProject: jest.fn(),
  };

  const service = new ProjectService(prisma as any, accessPolicy as any);

  beforeEach(() => {
    jest.clearAllMocks();
    accessPolicy.assertCanReadProject.mockResolvedValue(undefined);
  });

  it('updates planning fields for admin', async () => {
    prisma.project.findUnique
      .mockResolvedValueOnce({ project_id: 'p1', owner_id: 'owner1' })
      .mockResolvedValueOnce({ project_id: 'p1', phases: [] });
    prisma.phase.findFirst.mockResolvedValue({ status: PhaseStatus.ACTIVE });
    prisma.project.update.mockResolvedValue({ project_id: 'p1' });

    const result = await service.updatePlanning(
      'p1',
      { userId: 'admin1', role: UserRole.ADMIN },
      {
        expected_duration_value: 5,
        expected_duration_unit: 'days',
        estimated_budget_amount: 1200,
        estimated_budget_currency: 'USD',
      },
    );

    expect(prisma.project.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: {
        expected_duration_value: 5,
        expected_duration_unit: DurationUnit.DAYS,
        estimated_budget_amount: 1200,
        estimated_budget_currency: 'USD',
      },
    });
    expect(result.project_id).toBe('p1');
  });

  it('rejects non-privileged role', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', owner_id: 'owner1' });
    prisma.phase.findFirst.mockResolvedValue({ status: PhaseStatus.ACTIVE });

    await expect(
      service.updatePlanning(
        'p1',
        { userId: 'member1', role: UserRole.MEMBER },
        { expected_duration_value: 2 },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('validates expected_duration_value > 0', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', owner_id: 'owner1' });
    prisma.phase.findFirst.mockResolvedValue({ status: PhaseStatus.ACTIVE });

    await expect(
      service.updatePlanning(
        'p1',
        { userId: 'owner1', role: UserRole.OWNER },
        { expected_duration_value: 0 },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects update when PMV phase is completed', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', owner_id: 'owner1' });
    prisma.phase.findFirst.mockResolvedValue({ status: PhaseStatus.COMPLETED });

    await expect(
      service.updatePlanning(
        'p1',
        { userId: 'owner1', role: UserRole.OWNER },
        { expected_duration_value: 2 },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
