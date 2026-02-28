import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SupportEventType } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class SupportEventService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    project_id: string;
    type: SupportEventType;
    title: string;
    description: string;
    created_by: string;
  }) {
    if (!data?.project_id || !data?.type || !data?.title || !data?.description || !data?.created_by) {
      throw new BadRequestException('Missing required support event fields');
    }

    await this.ensureProjectExists(data.project_id);

    return this.prisma.supportEvent.create({
      data: {
        project_id: data.project_id,
        type: data.type,
        title: data.title,
        description: data.description,
        created_by: data.created_by,
      },
    });
  }

  async findAll(projectId?: string) {
    if (!projectId) {
      throw new BadRequestException('project_id is required');
    }
    await this.ensureProjectExists(projectId);

    return this.prisma.supportEvent.findMany({
      where: { project_id: projectId },
      orderBy: { created_at: 'desc' },
    });
  }

  async findById(id: string) {
    const supportEvent = await this.prisma.supportEvent.findUnique({
      where: { support_event_id: id },
    });
    if (!supportEvent) {
      throw new NotFoundException('Support event not found');
    }
    return supportEvent;
  }

  async update(id: string, data: { type?: SupportEventType; title?: string; description?: string }) {
    if (data.type === undefined && data.title === undefined && data.description === undefined) {
      throw new BadRequestException('Nothing to update');
    }

    const existing = await this.prisma.supportEvent.findUnique({
      where: { support_event_id: id },
    });
    if (!existing) {
      throw new NotFoundException('Support event not found');
    }

    return this.prisma.supportEvent.update({
      where: { support_event_id: id },
      data: {
        type: data.type,
        title: data.title,
        description: data.description,
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.supportEvent.findUnique({
      where: { support_event_id: id },
    });
    if (!existing) {
      throw new NotFoundException('Support event not found');
    }
    return this.prisma.supportEvent.delete({ where: { support_event_id: id } });
  }

  private async ensureProjectExists(projectId: string) {
    const project = await this.prisma.project.findUnique({ where: { project_id: projectId } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
  }
}
