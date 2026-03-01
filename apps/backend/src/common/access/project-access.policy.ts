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

    const role = await this.resolveActiveRole(user.userId, user.role);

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

  async assertCanReadProject(projectId: string, user: AuthUser) {
    if (!projectId) {
      throw new NotFoundException('Project not found');
    }
    if (!user?.userId) {
      throw new ForbiddenException('Not allowed to read this project');
    }

    const role = await this.resolveActiveRole(user.userId, user.role);
    if (role === UserRole.ADMIN) {
      return;
    }

    if (role !== UserRole.OWNER) {
      throw new ForbiddenException('Not allowed to read this project');
    }

    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { owner_id: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    if (project.owner_id !== user.userId) {
      throw new ForbiddenException('Not allowed to read this project');
    }
  }

  async getReadRole(user: AuthUser): Promise<UserRole> {
    if (!user?.userId) {
      throw new ForbiddenException('Not allowed to read project data');
    }
    const role = await this.resolveActiveRole(user.userId, user.role);
    if (role !== UserRole.ADMIN && role !== UserRole.OWNER) {
      throw new ForbiddenException('Not allowed to read project data');
    }
    return role;
  }

  private async resolveActiveRole(userId: string, providedRole?: UserRole) {
    const dbUser = await this.prisma.user.findUnique({
      where: { user_id: userId },
      select: { role: true, is_active: true },
    });
    if (!dbUser || !dbUser.is_active) {
      throw new ForbiddenException('Not allowed to access this project');
    }
    if (providedRole && dbUser.role !== providedRole) {
      throw new ForbiddenException('Not allowed to access this project');
    }
    return dbUser.role;
  }
}
