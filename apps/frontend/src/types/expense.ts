export interface Expense {
  expense_id: string;
  project_id: string;
  phase_id?: string | null;
  amount: number | string;
  category: string;
  description: string;
  state: string;
  rejection_reason?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}
