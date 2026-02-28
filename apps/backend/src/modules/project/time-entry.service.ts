import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PhaseStatus, PhaseType, UserRole } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class TimeEntryService {
  constructor(private readonly prisma: PrismaService) {}

  async createTimeEntry(
    projectId: string,
    user: { userId?: string; role?: UserRole },
    data: { hours?: number; note?: string },
  ) {
    if (!data || typeof data.hours !== 'number' || Number.isNaN(data.hours) || data.hours <= 0) {
      throw new BadRequestException('hours must be greater than 0');
    }

    if (data.note !== undefined && typeof data.note !== 'string') {
      throw new BadRequestException('note must be a string');
    }

    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { project_id: true, owner_id: true, phase: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    this.ensureUserAccess(project.owner_id, user);

    const phase = await this.prisma.phase.findFirst({
      where: { project_id: projectId, phase_type: project.phase },
      select: { status: true, phase_type: true },
    });
    if (!phase) {
      throw new NotFoundException('Phase not found');
    }

    if (phase.status === PhaseStatus.COMPLETED) {
      throw new ConflictException('Phase is completed');
    }

    if (phase.status !== PhaseStatus.ACTIVE) {
      throw new BadRequestException('Phase is not active');
    }

    return this.prisma.timeEntry.create({
      data: {
        project_id: projectId,
        phase: phase.phase_type,
        hours: data.hours,
        note: data.note,
        created_by: user.userId as string,
      },
    });
  }

  async listTimeEntries(
    projectId: string,
    user: { userId?: string; role?: UserRole },
    phaseParam?: string,
  ) {
    const project = await this.prisma.project.findUnique({
      where: { project_id: projectId },
      select: { project_id: true, owner_id: true, phase: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    this.ensureUserAccess(project.owner_id, user);

    const requestedPhase = this.parsePhase(phaseParam);
    if (requestedPhase && requestedPhase !== project.phase) {
      throw new BadRequestException('Phase does not match active project phase');
    }

    const phaseFilter = requestedPhase ?? project.phase;

    return this.prisma.timeEntry.findMany({
      where: { project_id: projectId, phase: phaseFilter },
      orderBy: { created_at: 'asc' },
    });
  }

  private ensureUserAccess(ownerId: string, user: { userId?: string; role?: UserRole }) {
    if (!user?.userId) {
      throw new ForbiddenException('Forbidden');
    }

    if (user?.role === UserRole.OWNER && user.userId !== ownerId) {
      throw new ForbiddenException('Only the owner can access this project');
    }

    if (user?.role !== UserRole.ADMIN && user?.role !== UserRole.OWNER) {
      throw new ForbiddenException('Forbidden');
    }
  }

  private parsePhase(phase?: string) {
    if (phase === undefined || phase === null || phase === '') {
      return undefined;
    }
    if (typeof phase !== 'string') {
      throw new BadRequestException('phase must be a string');
    }
    const normalized = phase.trim().toUpperCase();
    const phases = Object.values(PhaseType);
    if (!phases.includes(normalized as PhaseType)) {
      throw new BadRequestException('phase is invalid');
    }
    return normalized as PhaseType;
  }
}
