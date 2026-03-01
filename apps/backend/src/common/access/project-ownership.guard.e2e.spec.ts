import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ProjectAccessPolicy } from './project-access.policy';
import { ProjectOwnershipGuard } from './project-ownership.guard';

describe('ProjectOwnershipGuard (e2e-min)', () => {
  const reflector = {
    getAllAndOverride: jest.fn(),
  } as unknown as Reflector;

  const prisma = {
    user: { findUnique: jest.fn() },
    project: { findUnique: jest.fn() },
    phase: { findUnique: jest.fn() },
    approval: { findUnique: jest.fn() },
    milestone: { findUnique: jest.fn() },
    projectMemory: { findUnique: jest.fn() },
  };
  const resolver = {
    resolveProjectId: jest.fn(),
  };

  const policy = new ProjectAccessPolicy(prisma as any);
  const guard = new ProjectOwnershipGuard(reflector, resolver as any, policy);

  const makeContext = (user: { userId?: string; role?: UserRole }, projectId = 'p1') =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user,
          params: { id: projectId },
          body: {},
          method: 'POST',
          originalUrl: `/projects/${projectId}/activate`,
        }),
      }),
    }) as any;

  beforeEach(() => {
    jest.clearAllMocks();
    reflector.getAllAndOverride = jest.fn().mockReturnValue([{ type: 'projectParam', key: 'id' }]);
    resolver.resolveProjectId.mockResolvedValue('p1');
    prisma.user.findUnique.mockImplementation(({ where }: { where: { user_id: string } }) => {
      if (where.user_id === 'admin-1') return Promise.resolve({ role: UserRole.ADMIN, is_active: true });
      if (where.user_id === 'owner-1' || where.user_id === 'owner-2') {
        return Promise.resolve({ role: UserRole.OWNER, is_active: true });
      }
      return Promise.resolve(null);
    });
  });

  it('Caso 1: owner real muta su proyecto -> permitido', async () => {
    prisma.project.findUnique.mockResolvedValue({ owner_id: 'owner-1' });
    await expect(
      guard.canActivate(makeContext({ userId: 'owner-1', role: UserRole.OWNER })),
    ).resolves.toBe(true);
  });

  it('Caso 2: role OWNER pero no dueño -> 403', async () => {
    prisma.project.findUnique.mockResolvedValue({ owner_id: 'owner-1' });
    const warnSpy = jest.spyOn((guard as any).logger, 'warn');

    await expect(
      guard.canActivate(makeContext({ userId: 'owner-2', role: UserRole.OWNER })),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'project_ownership_denied',
        userId: 'owner-2',
        role: UserRole.OWNER,
        projectId: 'p1',
      }),
    );
  });

  it('Caso 3: ADMIN muta cualquier proyecto -> permitido', async () => {
    await expect(
      guard.canActivate(makeContext({ userId: 'admin-1', role: UserRole.ADMIN })),
    ).resolves.toBe(true);
    expect(prisma.project.findUnique).not.toHaveBeenCalled();
  });
});
