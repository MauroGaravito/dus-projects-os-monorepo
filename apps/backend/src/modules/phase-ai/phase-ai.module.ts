import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { ExternalApiConnector } from './connectors/external-api.connector';
import { OpenClawConnector } from './connectors/openclaw.connector';
import { VscodeConnector } from './connectors/vscode.connector';
import { PhaseAiController } from './phase-ai.controller';
import { PhaseAiService } from './phase-ai.service';

@Module({
  imports: [AiModule],
  controllers: [PhaseAiController],
  providers: [PhaseAiService, VscodeConnector, OpenClawConnector, ExternalApiConnector],
  exports: [PhaseAiService],
})
export class PhaseAiModule {}
