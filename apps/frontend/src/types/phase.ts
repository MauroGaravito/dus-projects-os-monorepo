export interface Phase {
  phase_id: string;
  project_id: string;
  phase_type: string;
  status: string;
  phase_start_date?: string | null;
  expected_duration_value?: number | null;
  expected_duration_unit?: string | null;
  elapsed_time?: number | null;
  time_status?: string | null;
  notes?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
}
