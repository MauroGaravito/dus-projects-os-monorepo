import { Body, Controller, Param, Patch, Post, Req } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { Roles } from '../../auth/roles.decorator';
import { RequireProjectOwnership } from '../../common/access/project-ownership.decorator';
import { PhaseService } from './phase.service';
import { CompletePhaseDto, PhaseReasonDto, UpdatePhaseFieldsDto } from './dto/complete-phase.dto';

@Controller('phases')
export class PhaseController {
  constructor(private readonly phaseService: PhaseService) {}

  @Post(':id/activate')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'phaseParam', key: 'id' }])
  activate(@Param('id') id: string, @Req() req: { user?: AuthUser }) {
    return this.phaseService.activate(id, req.user?.userId ?? '');
  }

  @Post(':id/complete')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'phaseParam', key: 'id' }])
  complete(@Param('id') id: string, @Body() body: CompletePhaseDto, @Req() req: { user?: AuthUser }) {
    return this.phaseService.complete(id, body?.completion_notes, req.user?.userId ?? '');
  }

  @Post(':id/block')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'phaseParam', key: 'id' }])
  block(@Param('id') id: string, @Body() body: PhaseReasonDto, @Req() req: { user?: AuthUser }) {
    return this.phaseService.block(id, body.reason, req.user?.userId ?? '');
  }

  @Post(':id/unblock')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'phaseParam', key: 'id' }])
  unblock(@Param('id') id: string, @Body() body: PhaseReasonDto, @Req() req: { user?: AuthUser }) {
    return this.phaseService.unblock(id, body.reason, req.user?.userId ?? '');
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'phaseParam', key: 'id' }])
  updatePhaseFields(@Param('id') id: string, @Body() body: UpdatePhaseFieldsDto, @Req() req: { user?: AuthUser }) {
    return this.phaseService.updatePhaseFields(id, body ?? {}, req.user?.userId ?? '');
  }
}
