export interface Approval {
  approval_id: string;
  project_id: string;
  phase_id: string;
  approval_type: string;
  status: string;
  requested_by?: string | null;
  requested_at?: string | null;
  request_summary?: string | null;
  request_notes?: string | null;
  snapshot_data?: unknown;
  decided_by?: string | null;
  decided_at?: string | null;
  decision?: string | null;
  decision_comment?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}
