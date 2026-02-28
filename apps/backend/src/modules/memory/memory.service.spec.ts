import { MemoryType, PhaseType } from '@prisma/client';
import { MemoryService } from './memory.service';

describe('MemoryService', () => {
  const prisma = {
    project: {
      findUnique: jest.fn(),
    },
    projectMemory: {
      findMany: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
  };
  const accessPolicy = {
    assertCanMutateProject: jest.fn(),
  };

  const service = new MemoryService(prisma as any, accessPolicy as any);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1' });
    accessPolicy.assertCanMutateProject.mockResolvedValue(undefined);
  });

  it('creates memory with auto summary when summary missing', async () => {
    prisma.projectMemory.create.mockResolvedValue({ id: 'm1' });
    await service.create({
      project_id: 'p1',
      phase: PhaseType.ANALYSIS,
      memory_type: MemoryType.OPERATIONAL,
      content: { a: 1 },
    }, 'u1');
    expect(prisma.projectMemory.create).toHaveBeenCalled();
  });

  it('returns prioritized memory order strategic > operational > conversational', async () => {
    prisma.projectMemory.findMany.mockResolvedValue([
      { id: '3', phase: PhaseType.ANALYSIS, memory_type: MemoryType.CONVERSATIONAL, summary: 'c', content: {}, created_at: new Date('2026-01-03') },
      { id: '2', phase: PhaseType.ANALYSIS, memory_type: MemoryType.OPERATIONAL, summary: 'o', content: {}, created_at: new Date('2026-01-02') },
      { id: '1', phase: PhaseType.ANALYSIS, memory_type: MemoryType.STRATEGIC, summary: 's', content: {}, created_at: new Date('2026-01-01') },
    ]);

    const rows = await service.getRelevantMemory('p1', PhaseType.ANALYSIS);
    expect(rows[0].memory_type).toBe(MemoryType.STRATEGIC);
    expect(rows[1].memory_type).toBe(MemoryType.OPERATIONAL);
    expect(rows[2].memory_type).toBe(MemoryType.CONVERSATIONAL);
  });
});
