import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PhaseType, ProjectState } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { ExternalApiConnector } from './connectors/external-api.connector';
import { OpenClawConnector } from './connectors/openclaw.connector';
import { VscodeConnector } from './connectors/vscode.connector';

@Injectable()
export class PhaseAiService {
  private readonly phaseOrder: PhaseType[] = [
    PhaseType.IDEA,
    PhaseType.ANALYSIS,
    PhaseType.PMV,
    PhaseType.BUILD,
    PhaseType.SUPPORT,
  ];

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
    private readonly vscodeConnector: VscodeConnector,
    private readonly openClawConnector: OpenClawConnector,
    private readonly externalApiConnector: ExternalApiConnector,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async getCapabilities(projectId: string, phase: PhaseType, user: AuthUser) {
    await this.ensureProject(projectId, user);
    const allTools = {
      vscode_api: this.vscodeConnector.describeCapabilities(),
      openclaw: this.openClawConnector.describeCapabilities(),
      external_api: this.externalApiConnector.describeCapabilities(),
    };

    const phaseMap: Record<PhaseType, string[]> = {
      [PhaseType.IDEA]: ['external_api'],
      [PhaseType.ANALYSIS]: ['external_api', 'vscode_api'],
      [PhaseType.PMV]: ['external_api', 'vscode_api', 'openclaw'],
      [PhaseType.BUILD]: ['vscode_api', 'openclaw', 'external_api'],
      [PhaseType.SUPPORT]: ['external_api', 'openclaw'],
    };

    const llmProfileMap: Record<PhaseType, string> = {
      [PhaseType.IDEA]: 'ideation-llm',
      [PhaseType.ANALYSIS]: 'analysis-agent',
      [PhaseType.PMV]: 'planning-llm',
      [PhaseType.BUILD]: 'execution-copilot',
      [PhaseType.SUPPORT]: 'support-agent',
    };

    return {
      phase,
      llm_profile: llmProfileMap[phase],
      user_must_approve_actions: true,
      tools: phaseMap[phase].map((id) => allTools[id as keyof typeof allTools]),
    };
  }

  async getPhaseContext(projectId: string, phase: PhaseType, user: AuthUser) {
    const project = await this.ensureProject(projectId, user);
    const ideaPhase = project.phases.find((item) => item.phase_type === PhaseType.IDEA);
    const analysisPhase = project.phases.find((item) => item.phase_type === PhaseType.ANALYSIS);
    const pmvPhase = project.phases.find((item) => item.phase_type === PhaseType.PMV);
    const buildPhase = project.phases.find((item) => item.phase_type === PhaseType.BUILD);
    const supportPhase = project.phases.find((item) => item.phase_type === PhaseType.SUPPORT);

    const cumulativeContext = {
      project: {
        id: project.project_id,
        code: project.project_code,
        name: project.name,
        state: project.state,
        current_phase: project.phase,
      },
      idea:
        this.phaseOrder.indexOf(phase) >= this.phaseOrder.indexOf(PhaseType.IDEA)
          ? {
              description: project.idea?.description ?? null,
              problem_statement: ideaPhase?.problem_statement ?? null,
              initial_idea: ideaPhase?.initial_idea ?? null,
              early_risks: ideaPhase?.early_risks ?? null,
            }
          : null,
      analysis:
        this.phaseOrder.indexOf(phase) >= this.phaseOrder.indexOf(PhaseType.ANALYSIS)
          ? {
              requirements_summary:
                project.analysis?.requirements_summary ?? analysisPhase?.requirements_summary ?? null,
              technical_analysis:
                project.analysis?.technical_analysis ?? analysisPhase?.technical_analysis ?? null,
              risk_assessment:
                project.analysis?.risk_assessment ?? analysisPhase?.risk_assessment ?? null,
              cost_time_estimates:
                project.analysis?.cost_time_estimates ?? analysisPhase?.cost_time_estimates ?? null,
              decision: project.analysis?.decision ?? null,
              decision_summary: project.analysis?.decision_summary ?? null,
              confidence_level: project.analysis?.confidence_level ?? null,
            }
          : null,
      pmv:
        this.phaseOrder.indexOf(phase) >= this.phaseOrder.indexOf(PhaseType.PMV)
          ? {
              status: pmvPhase?.status ?? null,
              scope_definition: pmvPhase?.scope_definition ?? null,
              in_scope: pmvPhase?.in_scope ?? null,
              out_of_scope: pmvPhase?.out_of_scope ?? null,
              acceptance_criteria: pmvPhase?.acceptance_criteria ?? null,
              pmv_deliverables: pmvPhase?.pmv_deliverables ?? null,
            }
          : null,
      build:
        this.phaseOrder.indexOf(phase) >= this.phaseOrder.indexOf(PhaseType.BUILD)
          ? {
              status: buildPhase?.status ?? null,
              approved_scope: buildPhase?.approved_scope ?? null,
              implementation_notes: buildPhase?.implementation_notes ?? null,
              change_log: buildPhase?.change_log ?? null,
            }
          : null,
      support:
        this.phaseOrder.indexOf(phase) >= this.phaseOrder.indexOf(PhaseType.SUPPORT)
          ? {
              status: supportPhase?.status ?? null,
              support_scope: supportPhase?.support_scope ?? null,
              support_notes: supportPhase?.support_notes ?? null,
              closure_criteria: supportPhase?.closure_criteria ?? null,
            }
          : null,
      approvals: project.approvals.map((approval) => ({
        type: approval.approval_type,
        status: approval.status,
        phase_id: approval.phase_id,
      })),
      milestones: project.milestones.map((milestone) => ({
        name: milestone.name,
        phase_type: milestone.phase_type,
        status: milestone.status,
        target_date: milestone.target_date,
      })),
    };

    return {
      phase,
      cumulative_context: cumulativeContext,
    };
  }

  async assistPhase(
    projectId: string,
    data: {
      phase: PhaseType;
      prompt: string;
      approved_tools?: string[];
      user_approval: boolean;
    },
    actorId: string,
  ) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    if (!data.user_approval) {
      throw new BadRequestException('Explicit user approval is required before AI assistance');
    }
    const user = { userId: actorId, role: undefined };
    const capabilities = await this.getCapabilities(projectId, data.phase, user);
    const context = await this.getPhaseContext(projectId, data.phase, user);
    const approvedTools = data.approved_tools ?? [];
    const requestedToolsAreAllowed = approvedTools.every((toolId) =>
      capabilities.tools.some((tool) => tool.id === toolId),
    );
    if (!requestedToolsAreAllowed) {
      throw new BadRequestException('One or more requested tools are not allowed for this phase');
    }

    const fallback =
      `Phase ${data.phase} assistance generated with ${approvedTools.length} approved tools. ` +
      'No external LLM response available, fallback mode active.';

    const response = await this.aiService.completeStructured(
      [
        {
          role: 'system',
          content:
            'You are a governance-first AI assistant. Keep recommendations actionable and explicitly reference phase rules.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            phase: data.phase,
            user_prompt: data.prompt,
            approved_tools: approvedTools,
            context: context.cumulative_context,
          }),
        },
      ],
      fallback,
    );

    return {
      phase: data.phase,
      approved_tools: approvedTools,
      user_approval: data.user_approval,
      response,
    };
  }

  private async ensureProject(projectId: string, user: AuthUser) {
    await this.accessPolicy.assertCanReadProject(projectId, user);
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      include: {
        phases: true,
        idea: true,
        analysis: true,
        approvals: true,
        milestones: true,
      },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.state === ProjectState.CANCELLED || project.state === ProjectState.CLOSED) {
      throw new BadRequestException('Project is not eligible for AI assistance');
    }
    return project;
  }
}
