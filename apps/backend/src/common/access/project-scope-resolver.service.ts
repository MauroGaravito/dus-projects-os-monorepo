import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectResolutionSource } from './project-ownership.decorator';

@Injectable()
export class ProjectScopeResolverService {
  constructor(private readonly prisma: PrismaService) {}

  async resolveProjectId(
    params: Record<string, unknown>,
    body: Record<string, unknown>,
    sources: ProjectResolutionSource[],
  ): Promise<string> {
    for (const source of sources) {
      const projectId = await this.resolveSource(params, body, source);
      if (projectId) {
        return projectId;
      }
    }
    throw new BadRequestException('Project context could not be resolved');
  }

  private async resolveSource(
    params: Record<string, unknown>,
    body: Record<string, unknown>,
    source: ProjectResolutionSource,
  ): Promise<string | null> {
    const rawValue =
      source.type.endsWith('Param') ? this.readString(params[source.key]) : this.readString(body[source.key]);
    if (!rawValue) {
      return null;
    }

    if (source.type === 'projectParam' || source.type === 'projectBody') {
      return rawValue;
    }

    if (source.type === 'phaseParam' || source.type === 'phaseBody') {
      const phase = await this.prisma.phase.findUnique({
        where: { phase_id: rawValue },
        select: { project_id: true },
      });
      if (!phase) {
        throw new NotFoundException('Phase not found');
      }
      return phase.project_id;
    }

    if (source.type === 'approvalParam') {
      const approval = await this.prisma.approval.findUnique({
        where: { approval_id: rawValue },
        select: { project_id: true },
      });
      if (!approval) {
        throw new NotFoundException('Approval not found');
      }
      return approval.project_id;
    }

    if (source.type === 'milestoneParam') {
      const milestone = await this.prisma.milestone.findUnique({
        where: { milestone_id: rawValue },
        select: { project_id: true },
      });
      if (!milestone) {
        throw new NotFoundException('Milestone not found');
      }
      return milestone.project_id;
    }

    if (source.type === 'memoryParam') {
      const memory = await this.prisma.projectMemory.findUnique({
        where: { id: rawValue },
        select: { project_id: true },
      });
      if (!memory) {
        throw new NotFoundException('Memory not found');
      }
      return memory.project_id;
    }

    return null;
  }

  private readString(value: unknown) {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
  }
}
