import { SetMetadata } from '@nestjs/common';

export const PROJECT_OWNERSHIP_EXEMPT_KEY = 'project_ownership_exempt';

export function ProjectOwnershipExempt(reason = 'explicit exemption') {
  return SetMetadata(PROJECT_OWNERSHIP_EXEMPT_KEY, reason);
}
