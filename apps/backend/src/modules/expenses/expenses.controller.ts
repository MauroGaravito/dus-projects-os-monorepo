import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ExpensesService } from './expenses.service';

@Controller()
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post('expenses')
  create(@Body() body: any) {
    return this.expensesService.createExpense(body);
  }

  @Patch('expenses/:id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.expensesService.updateExpense(id, body);
  }

  @Post('expenses/:id/approve')
  approve(@Param('id') id: string) {
    return this.expensesService.approveExpense(id);
  }

  @Post('expenses/:id/reject')
  reject(@Param('id') id: string, @Body() body: any) {
    return this.expensesService.rejectExpense(id, body?.reason);
  }

  @Post('expenses/:id/pay')
  pay(@Param('id') id: string) {
    return this.expensesService.markAsPaid(id);
  }

  @Get('projects/:projectId/expenses')
  getByProject(@Param('projectId') projectId: string) {
    return this.expensesService.getExpensesByProject(projectId);
  }
}
