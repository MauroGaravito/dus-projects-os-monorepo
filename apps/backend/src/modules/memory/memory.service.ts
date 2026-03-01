import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MemoryType, PhaseType, Prisma } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateMemoryDto } from './dto/create-memory.dto';

const PHASE_ORDER: PhaseType[] = [
  PhaseType.IDEA,
  PhaseType.ANALYSIS,
  PhaseType.PMV,
  PhaseType.BUILD,
  PhaseType.SUPPORT,
];

@Injectable()
export class MemoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async list(projectId: string, phase: PhaseType | undefined, user: AuthUser) {
    await this.accessPolicy.assertCanReadProject(projectId, user);
    return this.prisma.projectMemory.findMany({
      where: {
        project_id: projectId,
        phase,
      },
      orderBy: [{ created_at: 'desc' }],
      take: 100,
    });
  }

  async create(dto: CreateMemoryDto, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    await this.accessPolicy.assertCanMutateProject(dto.project_id, { userId: actorId });
    await this.ensureProject(dto.project_id);
    return this.prisma.projectMemory.create({
      data: {
        project_id: dto.project_id,
        phase: dto.phase,
        memory_type: dto.memory_type,
        content: dto.content as Prisma.InputJsonValue,
        summary: dto.summary ?? this.autoSummarize(dto.content),
      },
    });
  }

  async delete(id: string, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    const memory = await this.prisma.projectMemory.findUnique({ where: { id } });
    if (!memory) {
      throw new NotFoundException('Memory not found');
    }
    await this.accessPolicy.assertCanMutateProject(memory.project_id, { userId: actorId });
    await this.prisma.projectMemory.delete({ where: { id } });
    return { deleted: true };
  }

  async getRelevantMemory(projectId: string, currentPhase: PhaseType) {
    const currentIndex = PHASE_ORDER.indexOf(currentPhase);
    if (currentIndex < 0) {
      throw new BadRequestException('Invalid phase for memory retrieval');
    }

    const allowedPhases = PHASE_ORDER.filter((phase, index) => index <= currentIndex);
    const rows = await this.prisma.projectMemory.findMany({
      where: {
        project_id: projectId,
        phase: { in: allowedPhases },
      },
      orderBy: [{ created_at: 'desc' }],
      take: 120,
    });

    const priority = new Map<MemoryType, number>([
      [MemoryType.STRATEGIC, 0],
      [MemoryType.OPERATIONAL, 1],
      [MemoryType.CONVERSATIONAL, 2],
    ]);

    return rows.sort((a, b) => {
      const pa = priority.get(a.memory_type) ?? 99;
      const pb = priority.get(b.memory_type) ?? 99;
      if (pa !== pb) return pa - pb;
      return +new Date(b.created_at) - +new Date(a.created_at);
    });
  }

  autoSummarize(content: Record<string, unknown>) {
    const raw = JSON.stringify(content);
    const maxLen = 700;
    if (raw.length <= maxLen) {
      return raw;
    }
    return `${raw.slice(0, maxLen)}... [auto-summarized]`;
  }

  private async ensureProject(projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { project_id: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }
}
