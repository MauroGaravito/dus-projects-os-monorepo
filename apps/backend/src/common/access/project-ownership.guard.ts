import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthUser } from '../../auth/auth-user.type';
import {
  ProjectResolutionSource,
  REQUIRE_PROJECT_OWNERSHIP_KEY,
} from './project-ownership.decorator';
import { ProjectAccessPolicy } from './project-access.policy';
import { ProjectScopeResolverService } from './project-scope-resolver.service';

@Injectable()
export class ProjectOwnershipGuard implements CanActivate {
  private readonly logger = new Logger(ProjectOwnershipGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly resolver: ProjectScopeResolverService,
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

    const projectId = await this.resolver.resolveProjectId(
      request.params ?? {},
      request.body ?? {},
      sources,
    );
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

}

function requestMethod(request: { method?: unknown }) {
  return typeof request.method === 'string' ? request.method : 'UNKNOWN';
}

function requestUrl(request: { originalUrl?: unknown; url?: unknown }) {
  if (typeof request.originalUrl === 'string') return request.originalUrl;
  if (typeof request.url === 'string') return request.url;
  return 'UNKNOWN';
}
