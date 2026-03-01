import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ExpenseState, PhaseStatus } from '@prisma/client';
import { AuthUser } from '../../auth/auth-user.type';
import { ProjectAccessPolicy } from '../../common/access/project-access.policy';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class ExpensesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessPolicy: ProjectAccessPolicy,
  ) {}

  async createExpense(data: {
    project_id: string;
    phase_id?: string;
    amount: number;
    category: string;
    description: string;
  }, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    if (!data.project_id || !data.category || !data.description) {
      throw new BadRequestException('Missing required expense fields');
    }
    if (data.amount <= 0) {
      throw new BadRequestException('Amount must be greater than zero');
    }
    await this.accessPolicy.assertCanMutateProject(data.project_id, { userId: actorId });

    const project = await this.prisma.project.findUnique({
      where: { project_id: data.project_id },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (data.phase_id) {
      const phase = await this.prisma.phase.findUnique({ where: { phase_id: data.phase_id } });
      if (!phase) {
        throw new NotFoundException('Phase not found');
      }
      if (phase.project_id !== data.project_id) {
        throw new BadRequestException('Phase does not belong to project');
      }
      if (phase.status === PhaseStatus.COMPLETED) {
        throw new ConflictException('Phase is completed');
      }
    }

    return this.prisma.expense.create({
      data: {
        project_id: data.project_id,
        phase_id: data.phase_id,
        amount: data.amount,
        category: data.category,
        description: data.description,
        state: ExpenseState.DRAFT,
      },
    });
  }

  async updateExpense(
    expenseId: string,
    data: { amount?: number; category?: string; description?: string; phase_id?: string },
    actorId: string,
  ) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    const expense = await this.prisma.expense.findUnique({ where: { expense_id: expenseId } });
    if (!expense) {
      throw new NotFoundException('Expense not found');
    }
    await this.accessPolicy.assertCanMutateProject(expense.project_id, { userId: actorId });
    if (expense.state !== ExpenseState.DRAFT) {
      throw new BadRequestException('Expense is not editable');
    }

    if (data.amount !== undefined && data.amount <= 0) {
      throw new BadRequestException('Amount must be greater than zero');
    }
    if (data.category !== undefined && !data.category) {
      throw new BadRequestException('Category is required');
    }
    if (data.description !== undefined && !data.description) {
      throw new BadRequestException('Description is required');
    }

    if (data.phase_id) {
      const phase = await this.prisma.phase.findUnique({ where: { phase_id: data.phase_id } });
      if (!phase) {
        throw new NotFoundException('Phase not found');
      }
      if (phase.project_id !== expense.project_id) {
        throw new BadRequestException('Phase does not belong to project');
      }
      if (phase.status === PhaseStatus.COMPLETED) {
        throw new ConflictException('Phase is completed');
      }
    }

    if (expense.phase_id) {
      const currentPhase = await this.prisma.phase.findUnique({
        where: { phase_id: expense.phase_id },
      });
      if (currentPhase?.status === PhaseStatus.COMPLETED) {
        throw new ConflictException('Phase is completed');
      }
    }

    return this.prisma.expense.update({
      where: { expense_id: expenseId },
      data: {
        amount: data.amount ?? expense.amount,
        category: data.category ?? expense.category,
        description: data.description ?? expense.description,
        phase_id: data.phase_id ?? expense.phase_id,
      },
    });
  }

  async approveExpense(expenseId: string, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    const expense = await this.prisma.expense.findUnique({ where: { expense_id: expenseId } });
    if (!expense) {
      throw new NotFoundException('Expense not found');
    }
    await this.accessPolicy.assertCanMutateProject(expense.project_id, { userId: actorId });
    if (expense.state !== ExpenseState.DRAFT) {
      throw new BadRequestException('Expense is not in Draft');
    }
    const amount =
      typeof expense.amount === 'number'
        ? expense.amount
        : expense.amount.toNumber();
    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than zero');
    }

    return this.prisma.expense.update({
      where: { expense_id: expenseId },
      data: { state: ExpenseState.APPROVED },
    });
  }

  async rejectExpense(expenseId: string, reason: string, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    if (!reason) {
      throw new BadRequestException('Rejection reason required');
    }

    const expense = await this.prisma.expense.findUnique({ where: { expense_id: expenseId } });
    if (!expense) {
      throw new NotFoundException('Expense not found');
    }
    await this.accessPolicy.assertCanMutateProject(expense.project_id, { userId: actorId });
    if (expense.state !== ExpenseState.DRAFT) {
      throw new BadRequestException('Expense is not in Draft');
    }

    return this.prisma.expense.update({
      where: { expense_id: expenseId },
      data: { state: ExpenseState.REJECTED, rejection_reason: reason },
    });
  }

  async markAsPaid(expenseId: string, actorId: string) {
    if (!actorId) {
      throw new BadRequestException('Actor is required');
    }
    const expense = await this.prisma.expense.findUnique({ where: { expense_id: expenseId } });
    if (!expense) {
      throw new NotFoundException('Expense not found');
    }
    await this.accessPolicy.assertCanMutateProject(expense.project_id, { userId: actorId });
    if (expense.state !== ExpenseState.APPROVED) {
      throw new BadRequestException('Expense is not Approved');
    }

    return this.prisma.expense.update({
      where: { expense_id: expenseId },
      data: { state: ExpenseState.PAID },
    });
  }

  async getExpensesByProject(projectId: string, user: AuthUser) {
    const project = await this.prisma.project.findUnique({ where: { project_id: projectId } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    await this.accessPolicy.assertCanReadProject(projectId, user);

    return this.prisma.expense.findMany({
      where: { project_id: projectId },
    });
  }
}
