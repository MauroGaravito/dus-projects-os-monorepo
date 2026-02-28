import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DocumentType } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class DocumentService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    project_id: string;
    name: string;
    type: DocumentType;
    description?: string;
    external_url?: string;
    created_by: string;
  }) {
    if (!data?.project_id || !data?.name || !data?.type || !data?.created_by) {
      throw new BadRequestException('Missing required document fields');
    }

    await this.ensureProjectExists(data.project_id);

    return this.prisma.document.create({
      data: {
        project_id: data.project_id,
        name: data.name,
        type: data.type,
        description: data.description,
        external_url: data.external_url,
        created_by: data.created_by,
      },
    });
  }

  async findAll(projectId?: string) {
    if (!projectId) {
      throw new BadRequestException('project_id is required');
    }
    await this.ensureProjectExists(projectId);

    return this.prisma.document.findMany({
      where: { project_id: projectId },
      orderBy: { created_at: 'desc' },
    });
  }

  async findById(id: string) {
    const document = await this.prisma.document.findUnique({ where: { document_id: id } });
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    return document;
  }

  async update(
    id: string,
    data: { name?: string; type?: DocumentType; description?: string; external_url?: string },
  ) {
    if (
      data.name === undefined &&
      data.type === undefined &&
      data.description === undefined &&
      data.external_url === undefined
    ) {
      throw new BadRequestException('Nothing to update');
    }

    const existing = await this.prisma.document.findUnique({ where: { document_id: id } });
    if (!existing) {
      throw new NotFoundException('Document not found');
    }

    return this.prisma.document.update({
      where: { document_id: id },
      data: {
        name: data.name,
        type: data.type,
        description: data.description,
        external_url: data.external_url,
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.document.findUnique({ where: { document_id: id } });
    if (!existing) {
      throw new NotFoundException('Document not found');
    }
    return this.prisma.document.delete({ where: { document_id: id } });
  }

  private async ensureProjectExists(projectId: string) {
    const project = await this.prisma.project.findUnique({ where: { project_id: projectId } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
  }
}
