import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { DocumentType, UserRole } from '@prisma/client';
import { Request } from 'express';
import { Roles } from '../../auth/roles.decorator';
import { RequireProjectOwnership } from '../../common/access/project-ownership.decorator';
import { DocumentService } from './document.service';

@Controller('documents')
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectBody', key: 'project_id' }])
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
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  findAll(@Query('project_id') projectId: string, @Req() req: Request) {
    return this.documentService.findAll(projectId, (req.user as { userId?: string; role?: UserRole }) ?? {});
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  findById(@Param('id') id: string, @Req() req: Request) {
    return this.documentService.findById(id, (req.user as { userId?: string; role?: UserRole }) ?? {});
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'documentParam', key: 'id' }])
  update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body()
    body: { name?: string; type?: DocumentType; description?: string; external_url?: string },
  ) {
    const user = req.user as { userId?: string; role?: UserRole };
    return this.documentService.update(id, body ?? {}, user?.userId ?? '');
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'documentParam', key: 'id' }])
  remove(@Param('id') id: string, @Req() req: Request) {
    const user = req.user as { userId?: string; role?: UserRole };
    return this.documentService.remove(id, user?.userId ?? '');
  }
}
