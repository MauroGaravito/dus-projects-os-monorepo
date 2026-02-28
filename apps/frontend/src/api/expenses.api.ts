import { api } from "./axios";
import { Expense } from "../types/expense";

export interface CreateExpenseInput {
  project_id: string;
  phase_id?: string;
  amount: number;
  category: string;
  description: string;
}

export interface UpdateExpenseInput {
  amount?: number;
  category?: string;
  description?: string;
  phase_id?: string;
}

export async function listExpenses(projectId: string): Promise<Expense[]> {
  const { data } = await api.get<Expense[]>(`/projects/${projectId}/expenses`);
  return data;
}

export async function createExpense(input: CreateExpenseInput): Promise<Expense> {
  const { data } = await api.post<Expense>("/expenses", input);
  return data;
}

export async function updateExpense(expenseId: string, input: UpdateExpenseInput): Promise<Expense> {
  const { data } = await api.patch<Expense>(`/expenses/${expenseId}`, input);
  return data;
}

export async function approveExpense(expenseId: string): Promise<Expense> {
  const { data } = await api.post<Expense>(`/expenses/${expenseId}/approve`);
  return data;
}

export async function rejectExpense(expenseId: string, reason: string): Promise<Expense> {
  const { data } = await api.post<Expense>(`/expenses/${expenseId}/reject`, { reason });
  return data;
}

export async function payExpense(expenseId: string): Promise<Expense> {
  const { data } = await api.post<Expense>(`/expenses/${expenseId}/pay`);
  return data;
}
