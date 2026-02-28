import { Body, Controller, Param, Patch } from '@nestjs/common';
import { AnalysisService } from './analysis.service';
import { UpdateAnalysisDto } from './dto/update-analysis.dto';

@Controller()
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Patch('projects/:projectId/analysis')
  updateByProject(
    @Param('projectId') projectId: string,
    @Body() dto: UpdateAnalysisDto,
  ) {
    return this.analysisService.update(projectId, dto ?? {});
  }
}
