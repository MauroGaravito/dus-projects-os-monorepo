import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProjectAccessPolicy {
  constructor(private readonly prisma: PrismaService) {}

  async assertCanMutateProject(projectId: string, user: AuthUser) {
    if (!projectId) {
      throw new NotFoundException('Project not found');
    }

    if (user?.role === UserRole.ADMIN) {
      return;
    }

    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { owner_id: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const isOwner = user?.role === UserRole.OWNER && !!user.userId && user.userId === project.owner_id;
    if (!isOwner) {
      throw new ForbiddenException('Not allowed to mutate this project');
    }
  }
}
