import { RequestMethod } from '@nestjs/common';
import { ProjectResolutionSource } from './project-ownership.decorator';

export const MUTATING_METHODS = new Set<RequestMethod>([
  RequestMethod.POST,
  RequestMethod.PATCH,
  RequestMethod.PUT,
  RequestMethod.DELETE,
]);

export function normalizeRoutePath(controllerPath?: string, handlerPath?: string) {
  const first = trimSlashes(controllerPath ?? '');
  const second = trimSlashes(handlerPath ?? '');
  const parts = [first, second].filter(Boolean);
  return `/${parts.join('/')}`.replace(/\/+/g, '/');
}

export function inferProjectResolutionSources(
  method: RequestMethod | undefined,
  fullPath: string,
): ProjectResolutionSource[] | null {
  if (method === undefined || !MUTATING_METHODS.has(method)) {
    return null;
  }

  if (/^\/projects\/:(id|projectId)(\/|$)/.test(fullPath)) {
    const key = fullPath.includes('/:projectId') ? 'projectId' : 'id';
    return [{ type: 'projectParam', key }];
  }

  if (/^\/build\/:projectId(\/|$)/.test(fullPath)) {
    return [{ type: 'projectParam', key: 'projectId' }];
  }

  if (/^\/phases\/:id(\/|$)/.test(fullPath)) {
    return [{ type: 'phaseParam', key: 'id' }];
  }

  if (/^\/milestones\/:id(\/|$)/.test(fullPath)) {
    return [{ type: 'milestoneParam', key: 'id' }];
  }

  if (fullPath === '/approvals') {
    return [
      { type: 'projectBody', key: 'project_id' },
      { type: 'phaseBody', key: 'phase_id' },
    ];
  }

  if (/^\/approvals\/:id(\/|$)/.test(fullPath)) {
    return [{ type: 'approvalParam', key: 'id' }];
  }

  if (fullPath === '/memory') {
    return [{ type: 'projectBody', key: 'project_id' }];
  }

  if (/^\/memory\/:id(\/|$)/.test(fullPath)) {
    return [{ type: 'memoryParam', key: 'id' }];
  }

  if (fullPath === '/skills/:id/execute') {
    return [{ type: 'projectBody', key: 'project_id' }];
  }

  if (fullPath === '/documents') {
    return [{ type: 'projectBody', key: 'project_id' }];
  }

  if (/^\/documents\/:id(\/|$)/.test(fullPath)) {
    return [{ type: 'documentParam', key: 'id' }];
  }

  if (fullPath === '/support-events') {
    return [{ type: 'projectBody', key: 'project_id' }];
  }

  if (/^\/support-events\/:id(\/|$)/.test(fullPath)) {
    return [{ type: 'supportEventParam', key: 'id' }];
  }

  if (fullPath === '/expenses') {
    return [{ type: 'projectBody', key: 'project_id' }];
  }

  if (/^\/expenses\/:id(\/|$)/.test(fullPath)) {
    return [{ type: 'expenseParam', key: 'id' }];
  }

  if (/^\/ai\/phases\/:projectId\/assist$/.test(fullPath)) {
    return [{ type: 'projectParam', key: 'projectId' }];
  }

  return null;
}

export function isProjectScopedMutator(method: RequestMethod | undefined, fullPath: string) {
  if (method === undefined || !MUTATING_METHODS.has(method)) return false;
  return looksProjectScopedMutatorPath(fullPath);
}

export function looksProjectScopedMutatorPath(fullPath: string) {
  return (
    /^\/projects\/:[^/]+(\/|$)/.test(fullPath) ||
    /^\/build\/:[^/]+(\/|$)/.test(fullPath) ||
    /^\/phases\/:[^/]+(\/|$)/.test(fullPath) ||
    /^\/milestones\/:[^/]+(\/|$)/.test(fullPath) ||
    fullPath === '/approvals' ||
    /^\/approvals\/:[^/]+(\/|$)/.test(fullPath) ||
    fullPath === '/memory' ||
    /^\/memory\/:[^/]+(\/|$)/.test(fullPath) ||
    fullPath === '/skills/:id/execute' ||
    fullPath === '/documents' ||
    /^\/documents\/:[^/]+(\/|$)/.test(fullPath) ||
    fullPath === '/support-events' ||
    /^\/support-events\/:[^/]+(\/|$)/.test(fullPath) ||
    fullPath === '/expenses' ||
    /^\/expenses\/:[^/]+(\/|$)/.test(fullPath) ||
    /^\/ai\/phases\/:[^/]+\/assist$/.test(fullPath)
  );
}

function trimSlashes(value: string) {
  return value.replace(/^\/+|\/+$/g, '');
}
