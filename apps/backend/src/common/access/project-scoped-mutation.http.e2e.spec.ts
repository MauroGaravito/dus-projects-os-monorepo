import { CanActivate, Controller, ExecutionContext, INestApplication, Patch, Req } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import * as request from 'supertest';
import { AuthUser } from '../../auth/auth-user.type';
import { PrismaService } from '../prisma/prisma.service';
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

@Controller('projects')
class TestProjectController {
  @Patch(':id/idea')
  mutateWithoutDecorator(@Req() req: { user?: AuthUser }) {
    return { ok: true, actor: req.user?.userId ?? null };
  }
}

describe('ProjectScopedMutationGuard (http-e2e)', () => {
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
        if (where.project_id === 'p1') {
          return { owner_id: 'owner-1' };
        }
        return null;
      }),
    },
    phase: { findUnique: jest.fn() },
    approval: { findUnique: jest.fn() },
    milestone: { findUnique: jest.fn() },
    projectMemory: { findUnique: jest.fn() },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TestProjectController],
      providers: [
        Reflector,
        ProjectAccessPolicy,
        ProjectScopeResolverService,
        { provide: PrismaService, useValue: prisma },
        { provide: APP_GUARD, useClass: HeaderAuthGuard },
        { provide: APP_GUARD, useClass: ProjectScopedMutationGuard },
      ],
    })
      .overrideProvider(ProjectAccessPolicy)
      .useFactory({
        factory: () => new ProjectAccessPolicy(prisma as any),
      })
      .overrideProvider(ProjectScopeResolverService)
      .useFactory({
        factory: () => new ProjectScopeResolverService(prisma as any),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('Owner real muta su proyecto -> 200', async () => {
    await request(app.getHttpServer())
      .patch('/projects/p1/idea')
      .set('x-user-id', 'owner-1')
      .set('x-user-role', UserRole.OWNER)
      .expect(200);
  });

  it('OWNER no dueño -> 403', async () => {
    await request(app.getHttpServer())
      .patch('/projects/p1/idea')
      .set('x-user-id', 'owner-2')
      .set('x-user-role', UserRole.OWNER)
      .expect(403);
  });

  it('ADMIN muta cualquier proyecto -> 200', async () => {
    await request(app.getHttpServer())
      .patch('/projects/p1/idea')
      .set('x-user-id', 'admin-1')
      .set('x-user-role', UserRole.ADMIN)
      .expect(200);
  });
});
