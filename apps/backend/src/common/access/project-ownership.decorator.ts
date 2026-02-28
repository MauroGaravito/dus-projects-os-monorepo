import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { ProjectOwnershipGuard } from './project-ownership.guard';

export const REQUIRE_PROJECT_OWNERSHIP_KEY = 'require_project_ownership';

export type ProjectResolutionSourceType =
  | 'projectParam'
  | 'phaseParam'
  | 'approvalParam'
  | 'milestoneParam'
  | 'memoryParam'
  | 'projectBody'
  | 'phaseBody';

export type ProjectResolutionSource = {
  type: ProjectResolutionSourceType;
  key: string;
};

const defaultSources: ProjectResolutionSource[] = [{ type: 'projectParam', key: 'id' }];

export function RequireProjectOwnership(sources: ProjectResolutionSource[] = defaultSources) {
  return applyDecorators(
    SetMetadata(REQUIRE_PROJECT_OWNERSHIP_KEY, sources),
    UseGuards(ProjectOwnershipGuard),
  );
}
