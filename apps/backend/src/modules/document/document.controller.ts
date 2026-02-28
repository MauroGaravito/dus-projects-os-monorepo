import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { DocumentType } from '@prisma/client';
import { Request } from 'express';
import { DocumentService } from './document.service';

@Controller('documents')
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  @Post()
  create(
    @Req() req: Request,
    @Body()
    body: {
      project_id: string;
      name: string;
      type: DocumentType;
      description?: string;
      external_url?: string;
    },
  ) {
    const user = req.user as { userId?: string };
    return this.documentService.create({
      project_id: body?.project_id,
      name: body?.name,
      type: body?.type,
      description: body?.description,
      external_url: body?.external_url,
      created_by: user?.userId ?? '',
    });
  }

  @Get()
  findAll(@Query('project_id') projectId?: string) {
    return this.documentService.findAll(projectId);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.documentService.findById(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body()
    body: { name?: string; type?: DocumentType; description?: string; external_url?: string },
  ) {
    return this.documentService.update(id, body ?? {});
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.documentService.remove(id);
  }
}
