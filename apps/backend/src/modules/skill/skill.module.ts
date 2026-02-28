import { Module } from '@nestjs/common';
import { AiProfileModule } from '../ai-profile/ai-profile.module';
import { AiModule } from '../ai/ai.module';
import { MemoryModule } from '../memory/memory.module';
import { PhaseAiModule } from '../phase-ai/phase-ai.module';
import { SkillController } from './skill.controller';
import { SkillService } from './skill.service';

@Module({
  imports: [AiModule, PhaseAiModule, MemoryModule, AiProfileModule],
  controllers: [SkillController],
  providers: [SkillService],
  exports: [SkillService],
})
export class SkillModule {}
