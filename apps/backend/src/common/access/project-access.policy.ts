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

    if (!user?.userId) {
      throw new ForbiddenException('Not allowed to mutate this project');
    }

    let role = user.role;
    if (!role) {
      const dbUser = await this.prisma.user.findUnique({
        where: { user_id: user.userId },
        select: { role: true, is_active: true },
      });
      if (!dbUser || !dbUser.is_active) {
        throw new ForbiddenException('Not allowed to mutate this project');
      }
      role = dbUser.role;
    }

    if (role === UserRole.ADMIN) {
      return;
    }

    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { owner_id: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const isOwner = role === UserRole.OWNER && user.userId === project.owner_id;
    if (!isOwner) {
      throw new ForbiddenException('Not allowed to mutate this project');
    }
  }
}
