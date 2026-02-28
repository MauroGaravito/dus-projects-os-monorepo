export interface Milestone {
  milestone_id: string;
  project_id: string;
  phase_id: string;
  phase_type: string;
  name: string;
  description?: string | null;
  status: string;
  target_date?: string | null;
  completed_at?: string | null;
  notes?: string | null;
  blocked_reason?: string | null;
  created_at?: string | null;
  created_by?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
}
