import { Body, Controller, Param, Patch, Post } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { PhaseService } from './phase.service';
import { CompletePhaseDto, PhaseReasonDto, UpdatePhaseFieldsDto } from './dto/complete-phase.dto';

@Controller('phases')
export class PhaseController {
  constructor(private readonly phaseService: PhaseService) {}

  @Post(':id/activate')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  activate(@Param('id') id: string) {
    return this.phaseService.activate(id);
  }

  @Post(':id/complete')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  complete(@Param('id') id: string, @Body() body: CompletePhaseDto) {
    return this.phaseService.complete(id, body?.completion_notes);
  }

  @Post(':id/block')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  block(@Param('id') id: string, @Body() body: PhaseReasonDto) {
    return this.phaseService.block(id, body.reason);
  }

  @Post(':id/unblock')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  unblock(@Param('id') id: string, @Body() body: PhaseReasonDto) {
    return this.phaseService.unblock(id, body.reason);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  updatePhaseFields(@Param('id') id: string, @Body() body: UpdatePhaseFieldsDto) {
    return this.phaseService.updatePhaseFields(id, body ?? {});
  }
}
