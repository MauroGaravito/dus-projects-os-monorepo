import { SetMetadata } from '@nestjs/common';

export const REQUIRE_PROJECT_OWNERSHIP_KEY = 'require_project_ownership';

export type ProjectResolutionSourceType =
  | 'projectParam'
  | 'phaseParam'
  | 'approvalParam'
  | 'milestoneParam'
  | 'memoryParam'
  | 'documentParam'
  | 'supportEventParam'
  | 'expenseParam'
  | 'projectBody'
  | 'phaseBody';

export type ProjectResolutionSource = {
  type: ProjectResolutionSourceType;
  key: string;
};

const defaultSources: ProjectResolutionSource[] = [{ type: 'projectParam', key: 'id' }];

export function RequireProjectOwnership(sources: ProjectResolutionSource[] = defaultSources) {
  return SetMetadata(REQUIRE_PROJECT_OWNERSHIP_KEY, sources);
}
