import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { SupportEventType } from '@prisma/client';
import { Request } from 'express';
import { SupportEventService } from './support-event.service';

@Controller('support-events')
export class SupportEventController {
  constructor(private readonly supportEventService: SupportEventService) {}

  @Post()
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
  findAll(@Query('project_id') projectId?: string) {
    return this.supportEventService.findAll(projectId);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.supportEventService.findById(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: { type?: SupportEventType; title?: string; description?: string },
  ) {
    return this.supportEventService.update(id, body ?? {});
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.supportEventService.remove(id);
  }
}
