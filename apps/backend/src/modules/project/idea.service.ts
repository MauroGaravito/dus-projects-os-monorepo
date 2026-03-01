import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PhaseType, Prisma } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class IdeaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async getByProjectId(projectId: string, user: AuthUser) {
    await this.accessPolicy.assertCanReadProject(projectId, user);
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { project_id: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return this.prisma.idea.findUnique({ where: { project_id: projectId } });
  }

  async create(
    projectId: string,
    data: { description: string; sources?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput },
  ) {
    if (!data?.description) {
      throw new BadRequestException('Description is required');
    }
    await this.ensureProjectInIdea(projectId);

    return this.prisma.idea.upsert({
      where: { project_id: projectId },
      update: {
        description: data.description,
        sources: data.sources,
      },
      create: {
        project_id: projectId,
        description: data.description,
        sources: data.sources,
      },
    });
  }

  async update(
    projectId: string,
    data: { description?: string; sources?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput },
  ) {
    if (data?.description === undefined && data?.sources === undefined) {
      throw new BadRequestException('Nothing to update');
    }
    await this.ensureProjectInIdea(projectId);

    const existing = await this.prisma.idea.findUnique({ where: { project_id: projectId } });
    if (!existing) {
      throw new NotFoundException('Idea not found');
    }

    return this.prisma.idea.update({
      where: { project_id: projectId },
      data: {
        description: data.description,
        sources: data.sources,
      },
    });
  }

  private async ensureProjectInIdea(projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { phase: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.phase !== PhaseType.IDEA) {
      throw new BadRequestException('Idea content is read-only outside IDEA phase');
    }
  }
}
