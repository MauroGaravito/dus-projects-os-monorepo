import { PhaseType } from '@prisma/client';
import { SkillController } from './skill.controller';

describe('SkillController (e2e-min)', () => {
  const service = {
    listSkills: jest.fn(),
    getSkill: jest.fn(),
    executeSkill: jest.fn(),
    listAudit: jest.fn(),
  };
  const controller = new SkillController(service as any);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('GET /skills?phase=ANALYSIS lists skills by phase', async () => {
    service.listSkills.mockResolvedValue([{ id: 's1', phase: PhaseType.ANALYSIS }]);
    const result = await controller.listSkills('ANALYSIS');
    expect(service.listSkills).toHaveBeenCalledWith(PhaseType.ANALYSIS);
    expect(result).toHaveLength(1);
  });

  it('POST /skills/:id/execute forwards request and user id', async () => {
    service.executeSkill.mockResolvedValue({ skill_id: 's1', audit_id: 'a1' });
    const result = await controller.execute(
      's1',
      {
        project_id: 'p1',
        phase: PhaseType.BUILD,
        tools: ['openai'],
        user_approved: true,
      },
      { user: { userId: 'u1' } },
    );
    expect(service.executeSkill).toHaveBeenCalledWith(
      's1',
      expect.objectContaining({ project_id: 'p1', phase: PhaseType.BUILD }),
      'u1',
    );
    expect(result.audit_id).toBe('a1');
  });

  it('GET /skills/audit returns audit rows', async () => {
    service.listAudit.mockResolvedValue([{ id: 'a1' }]);
    const result = await controller.listAudit('p1', 'BUILD', 's1');
    expect(service.listAudit).toHaveBeenCalledWith('p1', PhaseType.BUILD, 's1');
    expect(result[0].id).toBe('a1');
  });
});
