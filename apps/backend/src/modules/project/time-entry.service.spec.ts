import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { PhaseStatus, PhaseType, UserRole } from '@prisma/client';
import { TimeEntryService } from './time-entry.service';

describe('TimeEntryService', () => {
  const prisma = {
    project: {
      findUnique: jest.fn(),
    },
    phase: {
      findFirst: jest.fn(),
    },
    timeEntry: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  };

  const service = new TimeEntryService(prisma as any);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates time entry in active phase', async () => {
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      owner_id: 'owner1',
      phase: PhaseType.PMV,
    });
    prisma.phase.findFirst.mockResolvedValue({
      status: PhaseStatus.ACTIVE,
      phase_type: PhaseType.PMV,
    });
    prisma.timeEntry.create.mockResolvedValue({ time_entry_id: 't1' });

    await service.createTimeEntry(
      'p1',
      { userId: 'owner1', role: UserRole.OWNER },
      { hours: 2.5, note: 'UI layout' },
    );

    expect(prisma.timeEntry.create).toHaveBeenCalledWith({
      data: {
        project_id: 'p1',
        phase: PhaseType.PMV,
        hours: 2.5,
        note: 'UI layout',
        created_by: 'owner1',
      },
    });
  });

  it('rejects create when phase is completed', async () => {
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      owner_id: 'owner1',
      phase: PhaseType.PMV,
    });
    prisma.phase.findFirst.mockResolvedValue({
      status: PhaseStatus.COMPLETED,
      phase_type: PhaseType.PMV,
    });

    await expect(
      service.createTimeEntry(
        'p1',
        { userId: 'owner1', role: UserRole.OWNER },
        { hours: 1.5 },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects list when phase query does not match', async () => {
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      owner_id: 'owner1',
      phase: PhaseType.PMV,
    });

    await expect(
      service.listTimeEntries('p1', { userId: 'admin1', role: UserRole.ADMIN }, 'BUILD'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects owner mismatch', async () => {
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      owner_id: 'owner1',
      phase: PhaseType.PMV,
    });

    await expect(
      service.listTimeEntries('p1', { userId: 'owner2', role: UserRole.OWNER }, 'PMV'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
