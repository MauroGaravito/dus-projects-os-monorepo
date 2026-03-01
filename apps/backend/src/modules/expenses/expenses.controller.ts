import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Roles } from '../../auth/roles.decorator';
import { RequireProjectOwnership } from '../../common/access/project-ownership.decorator';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto, RejectExpenseDto, UpdateExpenseDto } from './dto/expense.dto';

type RequestUser = { user?: { userId?: string; role?: UserRole } };

@Controller()
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post('expenses')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'projectBody', key: 'project_id' }])
  create(@Body() body: CreateExpenseDto, @Req() req: RequestUser) {
    return this.expensesService.createExpense(body, req.user?.userId ?? '');
  }

  @Patch('expenses/:id')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'expenseParam', key: 'id' }])
  update(@Param('id') id: string, @Body() body: UpdateExpenseDto, @Req() req: RequestUser) {
    return this.expensesService.updateExpense(id, body, req.user?.userId ?? '');
  }

  @Post('expenses/:id/approve')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'expenseParam', key: 'id' }])
  approve(@Param('id') id: string, @Req() req: RequestUser) {
    return this.expensesService.approveExpense(id, req.user?.userId ?? '');
  }

  @Post('expenses/:id/reject')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'expenseParam', key: 'id' }])
  reject(@Param('id') id: string, @Body() body: RejectExpenseDto, @Req() req: RequestUser) {
    return this.expensesService.rejectExpense(id, body.reason, req.user?.userId ?? '');
  }

  @Post('expenses/:id/pay')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  @RequireProjectOwnership([{ type: 'expenseParam', key: 'id' }])
  pay(@Param('id') id: string, @Req() req: RequestUser) {
    return this.expensesService.markAsPaid(id, req.user?.userId ?? '');
  }

  @Get('projects/:projectId/expenses')
  @Roles(UserRole.ADMIN, UserRole.OWNER)
  getByProject(@Param('projectId') projectId: string, @Req() req: RequestUser) {
    return this.expensesService.getExpensesByProject(projectId, req.user ?? {});
  }
}
