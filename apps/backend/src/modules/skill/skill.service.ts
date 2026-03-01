import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AiDecisionStyle, AiProfile, AiVerbosity, MemoryType, PhaseType, Prisma, ProjectState, Skill } from '@prisma/client';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { AiProfileService } from '../ai-profile/ai-profile.service';
import { MemoryService } from '../memory/memory.service';
import { PhaseAiService } from '../phase-ai/phase-ai.service';
import { ExecuteSkillDto } from './dto/execute-skill.dto';
import { PHASE_DEFAULT_TOOL_ALLOWLIST, SKILL_TEMPLATES } from './skill.templates';

@Injectable()
export class SkillService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
    private readonly phaseAiService: PhaseAiService,
    private readonly memoryService: MemoryService,
    private readonly aiProfileService: AiProfileService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async listSkills(phase?: PhaseType) {
    return this.prisma.skill.findMany({
      where: phase ? { phase } : undefined,
      orderBy: [{ phase: 'asc' }, { name: 'asc' }],
    });
  }

  async getSkill(id: string) {
    const skill = await this.prisma.skill.findUnique({ where: { id } });
    if (!skill) {
      throw new NotFoundException('Skill not found');
    }
    return skill;
  }

  async listAudit(projectId?: string, phase?: PhaseType, skillId?: string) {
    return this.prisma.skillInvocationAudit.findMany({
      where: {
        project_id: projectId,
        phase,
        skill_id: skillId,
      },
      orderBy: { created_at: 'desc' },
      take: 50,
      include: {
        skill: {
          select: { id: true, name: true, phase: true, description: true },
        },
      },
    });
  }

  async executeSkill(skillId: string, dto: ExecuteSkillDto, userId: string) {
    if (!userId) {
      throw new BadRequestException('Actor is required');
    }
    await this.accessPolicy.assertCanMutateProject(dto.project_id, { userId });
    const startedAt = Date.now();
    const skill = await this.getSkill(skillId);

    if (skill.phase !== dto.phase) {
      throw new BadRequestException('Skill phase does not match requested phase');
    }

    const project = await this.prisma.project.findUnique({
      where: { project_id: dto.project_id },
      select: { project_id: true, phase: true, state: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.state === ProjectState.CANCELLED || project.state === ProjectState.CLOSED) {
      throw new BadRequestException('Project is not eligible for skill execution');
    }
    if (project.phase !== skill.phase) {
      throw new BadRequestException('Skill can only run for the current project phase');
    }

    if (skill.requires_user_approval && !dto.user_approved) {
      throw new BadRequestException('Explicit user approval is required');
    }

    const requestedTools = this.normalizeTools(dto.tools ?? []);
    this.ensureToolsAllowed(skill, requestedTools);
    await this.ensureToolsAllowedByPhase(project.project_id, skill.phase, requestedTools, userId);

    const context = await this.phaseAiService.getPhaseContext(project.project_id, skill.phase, {
      userId,
      role: undefined,
    });
    const template = SKILL_TEMPLATES[skill.name];
    const aiProfile = await this.aiProfileService.getActiveProfile();
    this.ensureProfileToolsAllowed(aiProfile, requestedTools);
    const memory = await this.memoryService.getRelevantMemory(project.project_id, skill.phase);
    const previousSkillOutputs = (await this.prisma.skillInvocationAudit.findMany({
      where: {
        project_id: project.project_id,
        phase: skill.phase,
        status: 'SUCCESS',
      },
      orderBy: { created_at: 'desc' },
      take: 8,
    })) ?? [];
    const prompt = this.buildSkillPrompt(
      skill,
      dto.inputs ?? {},
      context.cumulative_context,
      aiProfile,
      memory,
      previousSkillOutputs,
    );
    const fallback = this.buildFallbackOutput(skill, dto.inputs ?? {}, context.cumulative_context);

    try {
      const response = await this.aiService.completeStructured(
        [
          { role: 'system', content: this.buildSystemPrompt(template.system, aiProfile) },
          { role: 'user', content: prompt },
        ],
        JSON.stringify(fallback),
        {
          temperature: template.temperature,
          max_tokens: template.max_tokens,
        },
      );

      const output = this.tryParseJson(response);
      const audit = await this.prisma.skillInvocationAudit.create({
        data: {
          skill_id: skill.id,
          project_id: dto.project_id,
          phase: dto.phase,
          inputs: dto.inputs as object | undefined,
          tools: requestedTools,
          user_id: userId,
          user_approved: dto.user_approved,
          status: 'SUCCESS',
          request_payload: {
            skill: skill.name,
            phase: dto.phase,
            tools: requestedTools,
          } as Prisma.InputJsonValue,
          response_payload: output as Prisma.InputJsonValue,
          duration_ms: Date.now() - startedAt,
        },
      });
      const createdMemory = await this.prisma.projectMemory.create({
        data: {
          project_id: dto.project_id,
          phase: dto.phase,
          memory_type: MemoryType.OPERATIONAL,
          content: {
            skill_name: skill.name,
            inputs: dto.inputs ?? {},
            output,
            used_profile: {
              id: aiProfile.id,
              name: aiProfile.name,
              decision_style: aiProfile.decision_style,
              risk_tolerance: aiProfile.risk_tolerance,
              verbosity: aiProfile.verbosity,
            },
          } as Prisma.InputJsonValue,
          summary: this.memoryService.autoSummarize({
            skill_name: skill.name,
            output,
          }),
        },
      });
      await this.prisma.skillExecutionMemoryLink.create({
        data: {
          skill_invocation_id: audit.id,
          memory_id: createdMemory.id,
        },
      });

      return {
        skill_id: skill.id,
        skill_name: skill.name,
        phase: skill.phase,
        output,
        audit_id: audit.id,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Skill execution failed';
      const audit = await this.prisma.skillInvocationAudit.create({
        data: {
          skill_id: skill.id,
          project_id: dto.project_id,
          phase: dto.phase,
          inputs: dto.inputs as object | undefined,
          tools: requestedTools,
          user_id: userId,
          user_approved: dto.user_approved,
          status: 'FAILED',
          request_payload: {
            skill: skill.name,
            phase: dto.phase,
            tools: requestedTools,
          } as Prisma.InputJsonValue,
          error_message: message,
          duration_ms: Date.now() - startedAt,
        },
      });
      throw new BadRequestException({
        message: 'Skill execution failed',
        audit_id: audit.id,
        details: message,
      });
    }
  }

  private ensureToolsAllowed(skill: Skill, tools: string[]) {
    const allowed = new Set(skill.allowed_tools.map((tool) => tool.toLowerCase()));
    const invalid = tools.filter((tool) => !allowed.has(tool.toLowerCase()));
    if (invalid.length > 0) {
      throw new BadRequestException(`Requested tools not allowed for this skill: ${invalid.join(', ')}`);
    }
  }

  private ensureProfileToolsAllowed(profile: AiProfile, tools: string[]) {
    const allowed = new Set(profile.allowed_tools.map((tool) => tool.toLowerCase()));
    const invalid = tools.filter((tool) => !allowed.has(tool.toLowerCase()));
    if (invalid.length > 0) {
      throw new BadRequestException(`Requested tools are not allowed by active AI profile: ${invalid.join(', ')}`);
    }
  }

  private async ensureToolsAllowedByPhase(
    projectId: string,
    phase: PhaseType,
    tools: string[],
    userId: string,
  ) {
    const capabilities = await this.phaseAiService.getCapabilities(projectId, phase, {
      userId,
      role: undefined,
    });
    const phaseTools = new Set([
      ...capabilities.tools.map((tool) => tool.id.toLowerCase()),
      ...PHASE_DEFAULT_TOOL_ALLOWLIST[phase].map((tool) => tool.toLowerCase()),
    ]);
    const invalid = tools.filter((tool) => !phaseTools.has(tool.toLowerCase()));
    if (invalid.length > 0) {
      throw new BadRequestException(`Requested tools are forbidden for phase ${phase}: ${invalid.join(', ')}`);
    }
  }

  private normalizeTools(tools: string[]) {
    return [...new Set(tools.map((tool) => tool.trim()).filter(Boolean))];
  }

  private buildSkillPrompt(
    skill: Skill,
    inputs: Record<string, unknown>,
    context: Record<string, unknown>,
    aiProfile: AiProfile,
    memory: Array<{
      id: string;
      phase: PhaseType;
      memory_type: MemoryType;
      summary: string;
      content: Prisma.JsonValue;
    }>,
    previousSkillOutputs: Array<{
      id: string;
      skill_id: string;
      response_payload: Prisma.JsonValue | null;
      created_at: Date;
    }>,
  ): string {
    const template = SKILL_TEMPLATES[skill.name];
    if (!template) {
      throw new BadRequestException(`No template configured for skill: ${skill.name}`);
    }
    return JSON.stringify(
      {
        task: template.user,
        skill: {
          id: skill.id,
          name: skill.name,
          phase: skill.phase,
          description: skill.description,
          input_schema: skill.input_schema,
          output_schema: skill.output_schema,
        },
        inputs,
        context,
        memory: memory.map((item) => ({
          id: item.id,
          phase: item.phase,
          type: item.memory_type,
          summary: item.summary,
          content: item.content,
        })),
        previous_skill_outputs: previousSkillOutputs.map((item) => ({
          id: item.id,
          skill_id: item.skill_id,
          output: item.response_payload,
          created_at: item.created_at.toISOString(),
        })),
        profile: {
          id: aiProfile.id,
          name: aiProfile.name,
          tone: aiProfile.tone,
          decision_style: aiProfile.decision_style,
          risk_tolerance: aiProfile.risk_tolerance,
          verbosity: aiProfile.verbosity,
        },
      },
      null,
      2,
    );
  }

  private buildSystemPrompt(base: string, profile: AiProfile) {
    const decisionBehavior = this.getDecisionBehavior(profile.decision_style);
    const verbosityBehavior = this.getVerbosityBehavior(profile.verbosity);
    return [
      base,
      profile.system_prompt_template,
      `Decision Style: ${profile.decision_style}`,
      `Risk tolerance (0-100): ${profile.risk_tolerance}`,
      `Tone: ${profile.tone}`,
      `Verbosity: ${profile.verbosity}`,
      `Behavior Rules: ${decisionBehavior}`,
      `Verbosity Rules: ${verbosityBehavior}`,
      'Never execute tools without explicit user approval already validated by backend.',
      'Return structured output aligned to output_schema and avoid generic prose.',
    ].join('\n');
  }

  private getDecisionBehavior(style: AiDecisionStyle) {
    if (style === AiDecisionStyle.CONSERVATIVE) {
      return 'Prioritize risks over opportunities. Avoid aggressive recommendations.';
    }
    if (style === AiDecisionStyle.AGGRESSIVE) {
      return 'Prioritize speed and decisive execution. Accept reasonable risks with mitigation.';
    }
    return 'Present explicit tradeoffs and balanced recommendations.';
  }

  private getVerbosityBehavior(verbosity: AiVerbosity) {
    if (verbosity === AiVerbosity.SHORT) return 'Use concise responses with key bullets only.';
    if (verbosity === AiVerbosity.DETAILED) return 'Provide detailed rationale and clearly separated sections.';
    return 'Use standard professional detail level.';
  }

  private buildFallbackOutput(
    skill: Skill,
    inputs: Record<string, unknown>,
    context: Record<string, unknown>,
  ) {
    return {
      skill_name: skill.name,
      phase: skill.phase,
      summary: `Fallback response for ${skill.name}. Configure external AI provider for richer output.`,
      next_actions: ['Review structured context', 'Validate recommendations with owner', 'Proceed with manual approval'],
      inputs_used: inputs,
      context_keys: Object.keys(context),
    };
  }

  private tryParseJson(raw: string): unknown {
    const trimmed = raw.trim();
    try {
      return JSON.parse(trimmed);
    } catch {
      return {
        summary: trimmed,
      };
    }
  }
}
