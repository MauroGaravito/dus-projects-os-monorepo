import { BadRequestException, ConflictException } from '@nestjs/common';
import { PhaseStatus, PhaseType } from '@prisma/client';
import { AnalysisService } from './analysis.service';

describe('AnalysisService', () => {
  const prisma = {
    analysis: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    project: {
      findUnique: jest.fn(),
    },
    phase: {
      findFirst: jest.fn(),
    },
  };
  const accessPolicy = {
    assertCanReadProject: jest.fn(),
  };

  const service = new AnalysisService(prisma as any, accessPolicy as any);

  beforeEach(() => {
    jest.clearAllMocks();
    accessPolicy.assertCanReadProject.mockResolvedValue(undefined);
  });

  it('updates analysis when it exists and project is in ANALYSIS phase', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', phase: PhaseType.ANALYSIS });
    prisma.phase.findFirst.mockResolvedValue({ status: PhaseStatus.ACTIVE });
    prisma.analysis.findUnique.mockResolvedValue({ analysis_id: 'a1', project_id: 'p1' });
    prisma.analysis.update.mockResolvedValue({ analysis_id: 'a1', project_id: 'p1' });

    await service.update('p1', { requirements_summary: 'req' });

    expect(prisma.analysis.update).toHaveBeenCalledWith({
      where: { project_id: 'p1' },
      data: {
        requirements_summary: 'req',
        technical_analysis: undefined,
        risk_assessment: undefined,
        cost_time_estimates: undefined,
        decision: undefined,
        decision_summary: undefined,
        confidence_level: undefined,
      },
    });
  });

  it('creates analysis when missing and then updates', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', phase: PhaseType.ANALYSIS });
    prisma.phase.findFirst.mockResolvedValue({ status: PhaseStatus.ACTIVE });
    prisma.analysis.findUnique.mockResolvedValue(null);
    prisma.analysis.create.mockResolvedValue({ analysis_id: 'a1', project_id: 'p1' });
    prisma.analysis.update.mockResolvedValue({ analysis_id: 'a1', project_id: 'p1' });

    await service.update('p1', { requirements_summary: 'req' });

    expect(prisma.analysis.create).toHaveBeenCalledWith({
      data: {
        project_id: 'p1',
        requirements_summary: '',
        technical_analysis: '',
        risk_assessment: '',
        cost_time_estimates: '',
      },
    });
    expect(prisma.analysis.update).toHaveBeenCalled();
  });

  it('rejects update when project is not in ANALYSIS phase', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', phase: PhaseType.IDEA });
    prisma.phase.findFirst.mockResolvedValue({ status: PhaseStatus.ACTIVE });

    await expect(service.update('p1', { requirements_summary: 'req' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects update when analysis phase is completed', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1', phase: PhaseType.ANALYSIS });
    prisma.phase.findFirst.mockResolvedValue({ status: PhaseStatus.COMPLETED });

    await expect(service.update('p1', { requirements_summary: 'req' })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('returns analysis when project exists', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1' });
    prisma.analysis.findUnique.mockResolvedValue({ analysis_id: 'a1', project_id: 'p1' });

    const result = await service.getByProjectId('p1', { userId: 'owner-1', role: undefined });

    expect(result).toEqual({ analysis_id: 'a1', project_id: 'p1' });
  });
});
