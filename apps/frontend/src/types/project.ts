export interface Project {
  project_id: string;
  project_code: string;
  name: string;
  description: string;
  client_id: string;
  owner_id: string;
  phase: string;
  state: string;
  estimated_budget_amount?: number | string | null;
  estimated_budget_currency?: string | null;
  approved_budget_amount?: number | string | null;
  approved_budget_currency?: string | null;
  approved_budget_approved_at?: string | null;
  approved_budget_approval_id?: string | null;
  phase_start_date?: string | null;
  expected_duration_value?: number | null;
  expected_duration_unit?: string | null;
  elapsed_time?: number | null;
  time_status?: string | null;
  is_standby?: boolean;
  is_cancelled?: boolean;
  is_closed?: boolean;
  cancelled_reason?: string | null;
  closed_reason?: string | null;
  created_at?: string | null;
  created_by?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
  phases?: {
    id: string;
    code: "IDEA" | "ANALYSIS" | "PMV" | "BUILD" | "SUPPORT";
    status: "NOT_STARTED" | "ACTIVE" | "BLOCKED" | "COMPLETED";
    problem_statement?: string | null;
    initial_idea?: string | null;
    early_risks?: string | null;
    scope_definition?: string | null;
    in_scope?: string | null;
    out_of_scope?: string | null;
    acceptance_criteria?: string | null;
    pmv_deliverables?: string | null;
    approved_scope?: string | null;
    implementation_notes?: string | null;
    change_log?: string | null;
  }[];
}

export interface PmvReadiness {
  score: number;
  missing_items: string[];
  risks: string[];
  suggested_next_actions: string[];
  can_request_scope_approval: boolean;
  can_request_budget_approval: boolean;
  can_complete_pmv: boolean;
}

