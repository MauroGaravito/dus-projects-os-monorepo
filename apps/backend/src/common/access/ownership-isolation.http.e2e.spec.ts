import {
  CanActivate,
  ExecutionContext,
  INestApplication,
} from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AuthUser } from '../../auth/auth-user.type';
import { RolesGuard } from '../../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.service';
import { ApprovalController } from '../../modules/approval/approval.controller';
import { ApprovalService } from '../../modules/approval/approval.service';
import { ExpensesController } from '../../modules/expenses/expenses.controller';
import { ExpensesService } from '../../modules/expenses/expenses.service';
import { ProjectAccessPolicy } from './project-access.policy';
import { ProjectScopeResolverService } from './project-scope-resolver.service';
import { ProjectScopedMutationGuard } from './project-scoped-mutation.guard';

class HeaderAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      user?: AuthUser;
      headers?: Record<string, string | undefined>;
    }>();
    const userId = req.headers?.['x-user-id'] ?? '';
    const role = (req.headers?.['x-user-role'] ?? '') as UserRole;
    req.user = { userId, role };
    return true;
  }
}

describe('Ownership Isolation (http-e2e)', () => {
  let app: INestApplication;

  const prisma = {
    user: {
      findUnique: jest.fn(async ({ where }: { where: { user_id: string } }) => {
        if (where.user_id === 'admin-1') return { role: UserRole.ADMIN, is_active: true };
        if (where.user_id === 'owner-1' || where.user_id === 'owner-2') {
          return { role: UserRole.OWNER, is_active: true };
        }
        return null;
      }),
    },
    project: {
      findUnique: jest.fn(async ({ where }: { where: { project_id: string } }) => {
        if (where.project_id === 'p1') return { project_id: 'p1', owner_id: 'owner-1', state: 'Active' };
        return null;
      }),
    },
    phase: { findUnique: jest.fn(), findFirst: jest.fn() },
    approval: { findUnique: jest.fn(), findMany: jest.fn(async () => []) },
    milestone: { findUnique: jest.fn() },
    projectMemory: { findUnique: jest.fn() },
    document: { findUnique: jest.fn() },
    supportEvent: { findUnique: jest.fn() },
    expense: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), findMany: jest.fn() },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ExpensesController, ApprovalController],
      providers: [
        Reflector,
        RolesGuard,
        ProjectAccessPolicy,
        ProjectScopeResolverService,
        ProjectScopedMutationGuard,
        ExpensesService,
        ApprovalService,
        { provide: PrismaService, useValue: prisma },
        { provide: APP_GUARD, useClass: HeaderAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_GUARD, useClass: ProjectScopedMutationGuard },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('blocks cross-project owner mutation on expenses', async () => {
    await request(app.getHttpServer())
      .post('/expenses')
      .set('x-user-id', 'owner-2')
      .set('x-user-role', UserRole.OWNER)
      .send({ project_id: 'p1', amount: 10, category: 'Ops', description: 'Hosting' })
      .expect(403);
  });

  it('blocks cross-project owner reads on approvals', async () => {
    await request(app.getHttpServer())
      .get('/approvals')
      .query({ project_id: 'p1' })
      .set('x-user-id', 'owner-2')
      .set('x-user-role', UserRole.OWNER)
      .expect(403);
  });
});
