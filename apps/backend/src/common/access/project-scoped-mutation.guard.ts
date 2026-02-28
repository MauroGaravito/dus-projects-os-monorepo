import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  RequestMethod,
} from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { AuthUser } from '../../auth/auth-user.type';
import { ProjectAccessPolicy } from './project-access.policy';
import { PROJECT_OWNERSHIP_EXEMPT_KEY } from './project-ownership-exempt.decorator';
import { ProjectResolutionSource, REQUIRE_PROJECT_OWNERSHIP_KEY } from './project-ownership.decorator';
import {
  inferProjectResolutionSources,
  looksProjectScopedMutatorPath,
  MUTATING_METHODS,
  normalizeRoutePath,
} from './project-scope.util';
import { ProjectScopeResolverService } from './project-scope-resolver.service';

@Injectable()
export class ProjectScopedMutationGuard implements CanActivate {
  private readonly logger = new Logger(ProjectScopedMutationGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly resolver: ProjectScopeResolverService,
    private readonly policy: ProjectAccessPolicy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') {
      return true;
    }

    const handler = context.getHandler();
    const controller = context.getClass();
    const methodMeta = this.reflector.getAllAndOverride<RequestMethod | undefined>(METHOD_METADATA, [
      handler,
      controller,
    ]);

    if (methodMeta === undefined || !MUTATING_METHODS.has(methodMeta)) {
      return true;
    }

    const exempt = this.reflector.getAllAndOverride<string | undefined>(PROJECT_OWNERSHIP_EXEMPT_KEY, [
      handler,
      controller,
    ]);
    if (exempt) {
      return true;
    }

    const classPath = this.reflector.getAllAndOverride<string | undefined>(PATH_METADATA, [controller]);
    const handlerPath = this.reflector.getAllAndOverride<string | undefined>(PATH_METADATA, [handler]);
    const fullPath = normalizeRoutePath(classPath, handlerPath);

    const explicitSources =
      this.reflector.getAllAndOverride<ProjectResolutionSource[] | undefined>(
        REQUIRE_PROJECT_OWNERSHIP_KEY,
        [handler, controller],
      ) ?? [];
    const sources = explicitSources.length ? explicitSources : inferProjectResolutionSources(methodMeta, fullPath);
    const scopedByPath = looksProjectScopedMutatorPath(fullPath);
    if (!sources) {
      if (scopedByPath) {
        throw new InternalServerErrorException(
          `Ownership resolver missing for mutator endpoint: ${RequestMethod[methodMeta]} ${fullPath}`,
        );
      }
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
          endpoint: `${request.method ?? 'UNKNOWN'} ${request.originalUrl ?? request.url ?? 'UNKNOWN'}`,
          timestamp: new Date().toISOString(),
        });
      }
      throw error;
    }

    return true;
  }
}
