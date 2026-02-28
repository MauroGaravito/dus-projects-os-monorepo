import { BadRequestException } from '@nestjs/common';
import { AiDecisionStyle, AiVerbosity, MemoryType, PhaseType, ProjectState } from '@prisma/client';
import { SkillService } from './skill.service';

describe('SkillService', () => {
  const prisma = {
    skill: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    project: {
      findUnique: jest.fn(),
    },
    skillInvocationAudit: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
    projectMemory: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
    skillExecutionMemoryLink: {
      create: jest.fn(),
    },
  };

  const aiService = {
    completeStructured: jest.fn(),
  };

  const phaseAiService = {
    getPhaseContext: jest.fn(),
    getCapabilities: jest.fn(),
  };

  const memoryService = {
    getRelevantMemory: jest.fn(),
    autoSummarize: jest.fn(),
  };

  const aiProfileService = {
    getActiveProfile: jest.fn(),
  };
  const accessPolicy = {
    assertCanMutateProject: jest.fn(),
  };

  const service = new SkillService(
    prisma as any,
    aiService as any,
    phaseAiService as any,
    memoryService as any,
    aiProfileService as any,
    accessPolicy as any,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    accessPolicy.assertCanMutateProject.mockResolvedValue(undefined);
    phaseAiService.getCapabilities.mockResolvedValue({
      phase: PhaseType.ANALYSIS,
      tools: [{ id: 'external_api' }, { id: 'vscode_api' }],
    });
    phaseAiService.getPhaseContext.mockResolvedValue({
      phase: PhaseType.ANALYSIS,
      cumulative_context: { project: { project_id: 'p1' } },
    });
    memoryService.getRelevantMemory.mockResolvedValue([]);
    memoryService.autoSummarize.mockReturnValue('summary');
    aiProfileService.getActiveProfile.mockResolvedValue({
      id: 'profile-1',
      name: 'balanced',
      tone: 'professional',
      decision_style: AiDecisionStyle.BALANCED,
      risk_tolerance: 50,
      verbosity: AiVerbosity.STANDARD,
      allowed_tools: ['external_api', 'vscode_api', 'openai'],
      system_prompt_template: 'template',
    });
    prisma.project.findUnique.mockResolvedValue({
      project_id: 'p1',
      phase: PhaseType.ANALYSIS,
      state: ProjectState.ACTIVE,
    });
    prisma.skill.findUnique.mockResolvedValue({
      id: 'skill-1',
      name: 'generate_risk_matrix',
      phase: PhaseType.ANALYSIS,
      description: 'x',
      input_schema: {},
      output_schema: {},
      allowed_tools: ['external_api', 'vscode_api'],
      requires_user_approval: true,
    });
    prisma.projectMemory.create.mockResolvedValue({ id: 'memory-1' });
    prisma.skillInvocationAudit.create.mockResolvedValue({ id: 'audit-1' });
    prisma.skillExecutionMemoryLink.create.mockResolvedValue({ id: 'link-1' });
    aiService.completeStructured.mockResolvedValue('{"risk_table":[{"risk":"scope drift"}],"comments":"ok"}');
  });

  it('fails when user approval is required but missing', async () => {
    await expect(
      service.executeSkill(
        'skill-1',
        {
          project_id: 'p1',
          phase: PhaseType.ANALYSIS,
          tools: ['external_api'],
          user_approved: false,
        },
        'u1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('fails when tool is forbidden by skill', async () => {
    await expect(
      service.executeSkill(
        'skill-1',
        {
          project_id: 'p1',
          phase: PhaseType.ANALYSIS,
          tools: ['openclaw'],
          user_approved: true,
        },
        'u1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('executes skill and writes audit log', async () => {
    const result = await service.executeSkill(
      'skill-1',
      {
        project_id: 'p1',
        phase: PhaseType.ANALYSIS,
        inputs: { horizon: '30d' },
        tools: ['external_api'],
        user_approved: true,
      },
      'u1',
    );

    expect(aiService.completeStructured).toHaveBeenCalled();
    expect(prisma.skillInvocationAudit.create).toHaveBeenCalled();
    expect(prisma.projectMemory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          memory_type: MemoryType.OPERATIONAL,
        }),
      }),
    );
    expect(prisma.skillExecutionMemoryLink.create).toHaveBeenCalled();
    expect(result.audit_id).toBe('audit-1');
  });

  it('applies active profile risk tolerance in system prompt', async () => {
    await service.executeSkill(
      'skill-1',
      {
        project_id: 'p1',
        phase: PhaseType.ANALYSIS,
        tools: ['external_api'],
        user_approved: true,
      },
      'u1',
    );
    const firstCall = aiService.completeStructured.mock.calls[0];
    const messages = firstCall[0] as Array<{ role: string; content: string }>;
    expect(messages[0].content).toContain('Risk tolerance (0-100): 50');
  });
});
