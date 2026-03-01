import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AnalysisDecision, ConfidenceLevel, PhaseStatus, PhaseType } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class AnalysisService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async getByProjectId(projectId: string, user: AuthUser) {
    await this.accessPolicy.assertCanReadProject(projectId, user);
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { project_id: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return this.prisma.analysis.findUnique({ where: { project_id: projectId } });
  }

  async create(
    projectId: string,
    data: {
      requirements_summary: string;
      technical_analysis: string;
      risk_assessment: string;
      cost_time_estimates: string;
      decision?: AnalysisDecision;
      decision_summary?: string;
      confidence_level?: ConfidenceLevel;
    },
  ) {
    if (
      !data?.requirements_summary ||
      !data?.technical_analysis ||
      !data?.risk_assessment ||
      !data?.cost_time_estimates
    ) {
      throw new BadRequestException('Missing required analysis fields');
    }

    await this.ensureProjectInAnalysis(projectId);

    return this.prisma.analysis.upsert({
      where: { project_id: projectId },
      update: {
        requirements_summary: data.requirements_summary,
        technical_analysis: data.technical_analysis,
        risk_assessment: data.risk_assessment,
        cost_time_estimates: data.cost_time_estimates,
        decision: data.decision,
        decision_summary: data.decision_summary,
        confidence_level: data.confidence_level,
      },
      create: {
        project_id: projectId,
        requirements_summary: data.requirements_summary,
        technical_analysis: data.technical_analysis,
        risk_assessment: data.risk_assessment,
        cost_time_estimates: data.cost_time_estimates,
        decision: data.decision,
        decision_summary: data.decision_summary,
        confidence_level: data.confidence_level,
      },
    });
  }

  async update(
    projectId: string,
    data: {
      requirements_summary?: string;
      technical_analysis?: string;
      risk_assessment?: string;
      cost_time_estimates?: string;
      decision?: AnalysisDecision;
      decision_summary?: string;
      confidence_level?: ConfidenceLevel;
    },
  ) {
    if (
      data.requirements_summary === undefined &&
      data.technical_analysis === undefined &&
      data.risk_assessment === undefined &&
      data.cost_time_estimates === undefined &&
      data.decision === undefined &&
      data.decision_summary === undefined &&
      data.confidence_level === undefined
    ) {
      throw new BadRequestException('Nothing to update');
    }

    await this.ensureProjectInAnalysis(projectId);

    const existing = await this.prisma.analysis.findUnique({ where: { project_id: projectId } });
    if (!existing) {
      await this.prisma.analysis.create({
        data: {
          project_id: projectId,
          requirements_summary: '',
          technical_analysis: '',
          risk_assessment: '',
          cost_time_estimates: '',
        },
      });
    }

    return this.prisma.analysis.update({
      where: { project_id: projectId },
      data: {
        requirements_summary: data.requirements_summary,
        technical_analysis: data.technical_analysis,
        risk_assessment: data.risk_assessment,
        cost_time_estimates: data.cost_time_estimates,
        decision: data.decision,
        decision_summary: data.decision_summary,
        confidence_level: data.confidence_level,
      },
    });
  }

  private async ensureProjectInAnalysis(projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { phase: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const phase = await this.prisma.phase.findFirst({
      where: { project_id: projectId, phase_type: PhaseType.ANALYSIS },
      select: { status: true },
    });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }
    if (phase.status === PhaseStatus.COMPLETED) {
      throw new ConflictException('Analysis phase is completed');
    }

    if (project.phase !== PhaseType.ANALYSIS) {
      throw new BadRequestException('Analysis is read-only outside ANALYSIS phase');
    }
  }
}
