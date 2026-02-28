import { Body, Controller, Get, Param, Post, Put, Req } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { UpsertAiProfileDto } from './dto/upsert-ai-profile.dto';
import { AiProfileService } from './ai-profile.service';

type RequestUser = { user?: { userId?: string } };

@Controller('ai-profiles')
export class AiProfileController {
  constructor(private readonly aiProfileService: AiProfileService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  list() {
    return this.aiProfileService.listProfiles();
  }

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() body: UpsertAiProfileDto, @Req() req: RequestUser) {
    return this.aiProfileService.createProfile(body, req.user?.userId);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() body: UpsertAiProfileDto, @Req() req: RequestUser) {
    return this.aiProfileService.updateProfile(id, body, req.user?.userId);
  }

  @Post(':id/activate')
  @Roles(UserRole.ADMIN)
  activate(@Param('id') id: string, @Req() req: RequestUser) {
    return this.aiProfileService.activateProfile(id, req.user?.userId);
  }
}
