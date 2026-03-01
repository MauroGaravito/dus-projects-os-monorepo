import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { SupportEventType, UserRole } from '@prisma/client';
import { Request } from 'express';
import { Roles } from '../../auth/roles.decorator';
import { RequireProjectOwnership } from '../../common/access/project-ownership.decorator';
import { SupportEventService } from './support-event.service';

@Controller('support-events')
export class SupportEventController {
  constructor(private readonly supportEventService: SupportEventService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectBody', key: 'project_id' }])
  create(
    @Req() req: Request,
    @Body()
    body: { project_id: string; type: SupportEventType; title: string; description: string },
  ) {
    const user = req.user as { userId?: string };
    return this.supportEventService.create({
      project_id: body?.project_id,
      type: body?.type,
      title: body?.title,
      description: body?.description,
      created_by: user?.userId ?? '',
    });
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  findAll(@Query('project_id') projectId: string, @Req() req: Request) {
    return this.supportEventService.findAll(projectId, (req.user as { userId?: string; role?: UserRole }) ?? {});
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  findById(@Param('id') id: string, @Req() req: Request) {
    return this.supportEventService.findById(id, (req.user as { userId?: string; role?: UserRole }) ?? {});
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'supportEventParam', key: 'id' }])
  update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { type?: SupportEventType; title?: string; description?: string },
  ) {
    const user = req.user as { userId?: string; role?: UserRole };
    return this.supportEventService.update(id, body ?? {}, user?.userId ?? '');
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'supportEventParam', key: 'id' }])
  remove(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { userId?: string; role?: UserRole };
    return this.supportEventService.remove(id, user?.userId ?? '');
  }
}
