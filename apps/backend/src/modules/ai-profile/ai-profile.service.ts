import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { UpsertAiProfileDto } from './dto/upsert-ai-profile.dto';

@Injectable()
export class AiProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async listProfiles() {
    return this.prisma.aiProfile.findMany({
      orderBy: [{ active: 'desc' }, { updated_at: 'desc' }],
    });
  }

  async createProfile(dto: UpsertAiProfileDto, changedBy?: string) {
    const created = await this.prisma.aiProfile.create({
      data: {
        ...dto,
        active: dto.active ?? false,
      },
    });

    await this.prisma.aiProfileChangeLog.create({
      data: {
        ai_profile_id: created.id,
        action: 'CREATED',
        changed_by: changedBy,
        payload: dto as unknown as Prisma.InputJsonValue,
      },
    });

    if (dto.active) {
      await this.activateProfile(created.id, changedBy);
    }

    return created;
  }

  async updateProfile(id: string, dto: UpsertAiProfileDto, changedBy?: string) {
    const existing = await this.prisma.aiProfile.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('AI profile not found');
    }

    const updated = await this.prisma.aiProfile.update({
      where: { id },
      data: {
        ...dto,
        active: dto.active ?? existing.active,
      },
    });

    await this.prisma.aiProfileChangeLog.create({
      data: {
        ai_profile_id: id,
        action: 'UPDATED',
        changed_by: changedBy,
        payload: dto as unknown as Prisma.InputJsonValue,
      },
    });

    if (dto.active) {
      await this.activateProfile(id, changedBy);
    }

    return updated;
  }

  async activateProfile(id: string, changedBy?: string) {
    const profile = await this.prisma.aiProfile.findUnique({ where: { id } });
    if (!profile) {
      throw new NotFoundException('AI profile not found');
    }

    await this.prisma.$transaction([
      this.prisma.aiProfile.updateMany({ data: { active: false } }),
      this.prisma.aiProfile.update({ where: { id }, data: { active: true } }),
      this.prisma.aiProfileChangeLog.create({
        data: {
          ai_profile_id: id,
          action: 'ACTIVATED',
          changed_by: changedBy,
          payload: { previously_active_global: true } as Prisma.InputJsonValue,
        },
      }),
    ]);

    return { activated: true, id };
  }

  async getActiveProfile() {
    const profile = await this.prisma.aiProfile.findFirst({
      where: { active: true },
      orderBy: { updated_at: 'desc' },
    });
    if (!profile) {
      throw new BadRequestException('No active AI profile configured');
    }
    return profile;
  }
}
