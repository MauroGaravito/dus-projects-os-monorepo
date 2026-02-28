import { MemoryType, PhaseType } from '@prisma/client';
import { MemoryController } from './memory.controller';

describe('MemoryController (e2e-min)', () => {
  const service = {
    list: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  };
  const controller = new MemoryController(service as any);

  beforeEach(() => jest.clearAllMocks());

  it('creates memory row', async () => {
    service.create.mockResolvedValue({ id: 'm1' });
    const result = await controller.create({
      project_id: 'p1',
      phase: PhaseType.BUILD,
      memory_type: MemoryType.OPERATIONAL,
      content: { skill: 'x' },
    }, { user: { userId: 'u1' } });
    expect(service.create).toHaveBeenCalled();
    expect(result.id).toBe('m1');
  });
});
