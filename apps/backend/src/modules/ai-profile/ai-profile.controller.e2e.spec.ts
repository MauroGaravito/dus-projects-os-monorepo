import { AiDecisionStyle, AiVerbosity } from '@prisma/client';
import { AiProfileController } from './ai-profile.controller';

describe('AiProfileController (e2e-min)', () => {
  const service = {
    listProfiles: jest.fn(),
    createProfile: jest.fn(),
    updateProfile: jest.fn(),
    activateProfile: jest.fn(),
  };
  const controller = new AiProfileController(service as any);

  beforeEach(() => jest.clearAllMocks());

  it('activates selected profile', async () => {
    service.activateProfile.mockResolvedValue({ activated: true, id: 'p1' });
    const result = await controller.activate('p1', { user: { userId: 'admin' } });
    expect(service.activateProfile).toHaveBeenCalledWith('p1', 'admin');
    expect(result.activated).toBe(true);
  });

  it('creates profile', async () => {
    service.createProfile.mockResolvedValue({ id: 'p2' });
    const result = await controller.create(
      {
        name: 'profile',
        description: 'desc',
        tone: 'tone',
        decision_style: AiDecisionStyle.CONSERVATIVE,
        risk_tolerance: 20,
        verbosity: AiVerbosity.SHORT,
        allowed_tools: ['openai'],
        system_prompt_template: 'template',
      },
      { user: { userId: 'admin' } },
    );
    expect(result.id).toBe('p2');
  });
});
