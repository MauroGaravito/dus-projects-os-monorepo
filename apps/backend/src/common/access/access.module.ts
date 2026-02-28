import { Global, Module } from '@nestjs/common';
import { MetadataScanner } from '@nestjs/core';
import { PrismaModule } from '../prisma/prisma.module';
import { ProjectAccessPolicy } from './project-access.policy';
import { ProjectOwnershipBootstrapValidator } from './project-ownership-bootstrap.validator';
import { ProjectOwnershipGuard } from './project-ownership.guard';
import { ProjectScopeResolverService } from './project-scope-resolver.service';
import { ProjectScopedMutationGuard } from './project-scoped-mutation.guard';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [
    MetadataScanner,
    ProjectAccessPolicy,
    ProjectScopeResolverService,
    ProjectOwnershipGuard,
    ProjectScopedMutationGuard,
    ProjectOwnershipBootstrapValidator,
  ],
  exports: [ProjectAccessPolicy, ProjectScopeResolverService, ProjectScopedMutationGuard],
})
export class AccessModule {}
