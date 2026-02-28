import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthUser } from '../../auth/auth-user.type';
import { PrismaService } from '../prisma/prisma.service';
import {
  ProjectResolutionSource,
  REQUIRE_PROJECT_OWNERSHIP_KEY,
} from './project-ownership.decorator';
import { ProjectAccessPolicy } from './project-access.policy';

@Injectable()
export class ProjectOwnershipGuard implements CanActivate {
  private readonly logger = new Logger(ProjectOwnershipGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly policy: ProjectAccessPolicy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const sources =
      this.reflector.getAllAndOverride<ProjectResolutionSource[]>(REQUIRE_PROJECT_OWNERSHIP_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    if (sources.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: AuthUser;
      params?: Record<string, unknown>;
      body?: Record<string, unknown>;
      method?: string;
      originalUrl?: string;
      url?: string;
    }>();

    const projectId = await this.resolveProjectId(request.params ?? {}, request.body ?? {}, sources);
    try {
      await this.policy.assertCanMutateProject(projectId, request.user ?? {});
    } catch (error) {
      if (error instanceof ForbiddenException) {
        this.logger.warn({
          event: 'project_ownership_denied',
          userId: request.user?.userId ?? null,
          role: request.user?.role ?? null,
          projectId,
          endpoint: `${requestMethod(request)} ${requestUrl(request)}`,
          timestamp: new Date().toISOString(),
        });
      }
      throw error;
    }
    return true;
  }

  private async resolveProjectId(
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

function requestMethod(request: { method?: unknown }) {
  return typeof request.method === 'string' ? request.method : 'UNKNOWN';
}

function requestUrl(request: { originalUrl?: unknown; url?: unknown }) {
  if (typeof request.originalUrl === 'string') return request.originalUrl;
  if (typeof request.url === 'string') return request.url;
  return 'UNKNOWN';
}
