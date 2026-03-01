import { Body, Controller, Delete, Get, Param, Post, Query, Req } from '@nestjs/common';
import { PhaseType, UserRole } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { Roles } from '../../auth/roles.decorator';
import { RequireProjectOwnership } from '../../common/access/project-ownership.decorator';
import { CreateMemoryDto } from './dto/create-memory.dto';
import { MemoryService } from './memory.service';

@Controller('memory')
export class MemoryController {
  constructor(private readonly memoryService: MemoryService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  list(@Query('project_id') projectId: string, @Query('phase') phase: PhaseType | undefined, @Req() req: { user?: AuthUser }) {
    return this.memoryService.list(projectId, phase, req.user ?? {});
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectBody', key: 'project_id' }])
  create(@Body() body: CreateMemoryDto, @Req() req: { user?: AuthUser }) {
    return this.memoryService.create(body, req.user?.userId ?? '');
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'memoryParam', key: 'id' }])
  delete(@Param('id') id: string, @Req() req: { user?: AuthUser }) {
    return this.memoryService.delete(id, req.user?.userId ?? '');
  }
}
