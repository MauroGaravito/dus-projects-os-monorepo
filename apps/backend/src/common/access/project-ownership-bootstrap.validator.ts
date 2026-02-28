import { Injectable, OnModuleInit, RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { MetadataScanner, ModulesContainer, Reflector } from '@nestjs/core';
import { PROJECT_OWNERSHIP_EXEMPT_KEY } from './project-ownership-exempt.decorator';
import { ProjectResolutionSource, REQUIRE_PROJECT_OWNERSHIP_KEY } from './project-ownership.decorator';
import {
  inferProjectResolutionSources,
  looksProjectScopedMutatorPath,
  MUTATING_METHODS,
  normalizeRoutePath,
} from './project-scope.util';

@Injectable()
export class ProjectOwnershipBootstrapValidator implements OnModuleInit {
  constructor(
    private readonly modulesContainer: ModulesContainer,
    private readonly metadataScanner: MetadataScanner,
    private readonly reflector: Reflector,
  ) {}

  onModuleInit() {
    const errors: string[] = [];

    for (const moduleRef of this.modulesContainer.values()) {
      for (const controllerRef of moduleRef.controllers.values()) {
        const instance = controllerRef.instance;
        const metatype = controllerRef.metatype;
        if (!instance || !metatype) continue;

        const controllerPath =
          this.reflector.getAllAndOverride<string | undefined>(PATH_METADATA, [metatype]) ?? '';
        const prototype = Object.getPrototypeOf(instance);
        const methodNames = this.metadataScanner.getAllMethodNames(prototype);

        for (const methodName of methodNames) {
          const handler = prototype[methodName];
          if (typeof handler !== 'function') continue;

          const method =
            this.reflector.getAllAndOverride<RequestMethod | undefined>(METHOD_METADATA, [handler]) ??
            undefined;
          if (method === undefined || !MUTATING_METHODS.has(method)) continue;

          const exempt =
            this.reflector.getAllAndOverride<string | undefined>(PROJECT_OWNERSHIP_EXEMPT_KEY, [
              handler,
              metatype,
            ]) ?? undefined;
          if (exempt) continue;

          const handlerPath =
            this.reflector.getAllAndOverride<string | undefined>(PATH_METADATA, [handler]) ?? '';
          const fullPath = normalizeRoutePath(controllerPath, handlerPath);
          const explicit =
            this.reflector.getAllAndOverride<ProjectResolutionSource[] | undefined>(
              REQUIRE_PROJECT_OWNERSHIP_KEY,
              [handler, metatype],
            ) ?? [];
          const inferred = inferProjectResolutionSources(method, fullPath);
          const looksScoped = looksProjectScopedMutatorPath(fullPath);
          if (!looksScoped) continue;

          const resolved = explicit.length > 0 ? explicit : inferred;
          if (!resolved || resolved.length === 0) {
            errors.push(`${RequestMethod[method]} ${fullPath} (${metatype.name}.${methodName})`);
          }
        }
      }
    }

    if (errors.length > 0) {
      throw new Error(
        [
          'Fail-closed ownership bootstrap validation failed.',
          'Project-scoped mutators must declare resolver metadata or be inferable by convention.',
          ...errors.map((item) => ` - ${item}`),
        ].join('\n'),
      );
    }
  }
}
