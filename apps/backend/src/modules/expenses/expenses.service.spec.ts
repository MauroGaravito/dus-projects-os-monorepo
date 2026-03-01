import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ExpenseState } from '@prisma/client';
import { ExpensesService } from './expenses.service';

describe('ExpensesService', () => {
  const prisma = {
    project: { findUnique: jest.fn() },
    phase: { findUnique: jest.fn() },
    expense: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
  };
  const accessPolicy = {
    assertCanMutateProject: jest.fn(),
    assertCanReadProject: jest.fn(),
  };

  const service = new ExpensesService(prisma as any, accessPolicy as any);

  beforeEach(() => {
    jest.clearAllMocks();
    accessPolicy.assertCanMutateProject.mockResolvedValue(undefined);
    accessPolicy.assertCanReadProject.mockResolvedValue(undefined);
  });

  it('creates expense in DRAFT when project exists and amount is valid', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1' });
    prisma.expense.create.mockResolvedValue({ expense_id: 'e1', state: ExpenseState.DRAFT });

    await service.createExpense({
      project_id: 'p1',
      amount: 100,
      category: 'Ops',
      description: 'Hosting',
    }, 'owner-1');

    expect(prisma.expense.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ state: ExpenseState.DRAFT }),
      }),
    );
  });

  it('rejects create when project does not exist', async () => {
    prisma.project.findUnique.mockResolvedValue(null);

    await expect(
      service.createExpense({
        project_id: 'p1',
        amount: 100,
        category: 'Ops',
        description: 'Hosting',
      }, 'owner-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('validates phase belongs to project when phase_id provided', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1' });
    prisma.phase.findUnique.mockResolvedValue({ phase_id: 'ph1', project_id: 'p2' });

    await expect(
      service.createExpense({
        project_id: 'p1',
        phase_id: 'ph1',
        amount: 50,
        category: 'Ops',
        description: 'Tooling',
      }, 'owner-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updates expense only in DRAFT', async () => {
    prisma.expense.findUnique.mockResolvedValue({
      expense_id: 'e1',
      project_id: 'p1',
      amount: 10,
      category: 'Ops',
      description: 'Old',
      state: ExpenseState.DRAFT,
    });
    prisma.expense.update.mockResolvedValue({ expense_id: 'e1' });

    await service.updateExpense('e1', { amount: 20 }, 'owner-1');

    expect(prisma.expense.update).toHaveBeenCalled();
  });

  it('rejects update when not in DRAFT', async () => {
    prisma.expense.findUnique.mockResolvedValue({
      expense_id: 'e1',
      project_id: 'p1',
      amount: 10,
      category: 'Ops',
      description: 'Old',
      state: ExpenseState.APPROVED,
    });

    await expect(service.updateExpense('e1', { amount: 20 }, 'owner-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('approves only from DRAFT', async () => {
    prisma.expense.findUnique.mockResolvedValue({
      expense_id: 'e1',
      amount: 10,
      state: ExpenseState.DRAFT,
    });
    prisma.expense.update.mockResolvedValue({ expense_id: 'e1', state: ExpenseState.APPROVED });

    await service.approveExpense('e1', 'owner-1');

    expect(prisma.expense.update).toHaveBeenCalledWith({
      where: { expense_id: 'e1' },
      data: { state: ExpenseState.APPROVED },
    });
  });

  it('rejects approval when amount is not greater than zero', async () => {
    prisma.expense.findUnique.mockResolvedValue({
      expense_id: 'e1',
      amount: 0,
      state: ExpenseState.DRAFT,
    });

    await expect(service.approveExpense('e1', 'owner-1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects only from DRAFT with reason', async () => {
    prisma.expense.findUnique.mockResolvedValue({
      expense_id: 'e1',
      state: ExpenseState.DRAFT,
    });
    prisma.expense.update.mockResolvedValue({ expense_id: 'e1', state: ExpenseState.REJECTED });

    await service.rejectExpense('e1', 'invalid', 'owner-1');

    expect(prisma.expense.update).toHaveBeenCalledWith({
      where: { expense_id: 'e1' },
      data: { state: ExpenseState.REJECTED, rejection_reason: 'invalid' },
    });
  });

  it('rejects without reason', async () => {
    await expect(service.rejectExpense('e1', '', 'owner-1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('pays only from APPROVED', async () => {
    prisma.expense.findUnique.mockResolvedValue({
      expense_id: 'e1',
      state: ExpenseState.APPROVED,
    });
    prisma.expense.update.mockResolvedValue({ expense_id: 'e1', state: ExpenseState.PAID });

    await service.markAsPaid('e1', 'owner-1');

    expect(prisma.expense.update).toHaveBeenCalledWith({
      where: { expense_id: 'e1' },
      data: { state: ExpenseState.PAID },
    });
  });

  it('returns expenses by project when project exists', async () => {
    prisma.project.findUnique.mockResolvedValue({ project_id: 'p1' });
    prisma.expense.findMany.mockResolvedValue([{ expense_id: 'e1' }]);

    const result = await service.getExpensesByProject('p1', { userId: 'owner-1', role: undefined });

    expect(result).toHaveLength(1);
  });
});
