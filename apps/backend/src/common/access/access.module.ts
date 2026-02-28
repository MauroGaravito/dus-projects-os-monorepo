import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ProjectAccessPolicy } from './project-access.policy';
import { ProjectOwnershipGuard } from './project-ownership.guard';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [ProjectAccessPolicy, ProjectOwnershipGuard],
  exports: [ProjectAccessPolicy, ProjectOwnershipGuard],
})
export class AccessModule {}
