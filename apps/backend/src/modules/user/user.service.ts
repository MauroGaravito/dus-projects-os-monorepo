import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class UserService {
  private readonly saltRounds = 10;

  constructor(private readonly prisma: PrismaService) {}

  async create(data: { email: string; password: string; role: UserRole }) {
    if (!data?.email || !data?.password || !data?.role) {
      throw new BadRequestException('Email, password, and role are required');
    }

    const existing = await this.prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new BadRequestException('Email already in use');
    }

    const passwordHash = await bcrypt.hash(data.password, this.saltRounds);
    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        password_hash: passwordHash,
        role: data.role,
        is_active: true,
      },
    });

    return this.toResponse(user);
  }

  async findAll() {
    const users = await this.prisma.user.findMany({
      orderBy: { created_at: 'desc' },
    });
    return users.map((user) => this.toResponse(user));
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { user_id: id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.toResponse(user);
  }

  async update(id: string, data: { role?: UserRole; is_active?: boolean }) {
    if (data.role === undefined && data.is_active === undefined) {
      throw new BadRequestException('Nothing to update');
    }

    const existing = await this.prisma.user.findUnique({ where: { user_id: id } });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    const user = await this.prisma.user.update({
      where: { user_id: id },
      data: {
        role: data.role,
        is_active: data.is_active,
      },
    });
    return this.toResponse(user);
  }

  private toResponse(user: {
    user_id: string;
    email: string;
    role: UserRole;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
  }) {
    return {
      id: user.user_id,
      email: user.email,
      role: user.role,
      is_active: user.is_active,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  }
}
