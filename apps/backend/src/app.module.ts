import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { AccessModule } from './common/access/access.module';
import { ProjectScopedMutationGuard } from './common/access/project-scoped-mutation.guard';
import { PrismaModule } from './common/prisma/prisma.module';
import { ApprovalModule } from './modules/approval/approval.module';
import { AiModule } from './modules/ai/ai.module';
import { AiProfileModule } from './modules/ai-profile/ai-profile.module';
import { BuildModule } from './modules/build/build.module';
import { DocumentModule } from './modules/document/document.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { MilestoneModule } from './modules/milestone/milestone.module';
import { PhaseAiModule } from './modules/phase-ai/phase-ai.module';
import { PhaseModule } from './modules/phase/phase.module';
import { ProjectModule } from './modules/project/project.module';
import { SkillModule } from './modules/skill/skill.module';
import { SupportEventModule } from './modules/support-event/support-event.module';
import { UserModule } from './modules/user/user.module';
import { MemoryModule } from './modules/memory/memory.module';
import { configuration } from './config/configuration';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    PrismaModule,
    AccessModule,
    AiModule,
    AiProfileModule,
    MemoryModule,
    AuthModule,
    ProjectModule,
    SkillModule,
    BuildModule,
    PhaseAiModule,
    PhaseModule,
    ApprovalModule,
    MilestoneModule,
    DocumentModule,
    SupportEventModule,
    ExpensesModule,
    UserModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: ProjectScopedMutationGuard },
  ],
})
export class AppModule {}
