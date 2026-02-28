import { AiDecisionStyle, AiVerbosity } from '@prisma/client';
import { AiProfileService } from './ai-profile.service';

describe('AiProfileService', () => {
  const prisma = {
    aiProfile: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
    aiProfileChangeLog: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const service = new AiProfileService(prisma as any);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(async (ops: any[]) => {
      for (const op of ops) await op;
      return [];
    });
  });

  it('activates profile and deactivates previous', async () => {
    prisma.aiProfile.findUnique.mockResolvedValue({ id: 'p1' });
    prisma.aiProfile.updateMany.mockResolvedValue({ count: 1 });
    prisma.aiProfile.update.mockResolvedValue({ id: 'p1', active: true });
    prisma.aiProfileChangeLog.create.mockResolvedValue({ id: 'log1' });

    const res = await service.activateProfile('p1', 'admin');
    expect(res.activated).toBe(true);
    expect(prisma.aiProfile.updateMany).toHaveBeenCalled();
    expect(prisma.aiProfile.update).toHaveBeenCalledWith({ where: { id: 'p1' }, data: { active: true } });
  });

  it('creates profile change log on create', async () => {
    prisma.aiProfile.create.mockResolvedValue({ id: 'p2', active: false });
    prisma.aiProfileChangeLog.create.mockResolvedValue({ id: 'log2' });
    await service.createProfile(
      {
        name: 'x',
        description: 'd',
        tone: 't',
        decision_style: AiDecisionStyle.BALANCED,
        risk_tolerance: 30,
        verbosity: AiVerbosity.STANDARD,
        allowed_tools: ['openai'],
        system_prompt_template: 'template',
      },
      'admin',
    );
    expect(prisma.aiProfileChangeLog.create).toHaveBeenCalled();
  });
});
