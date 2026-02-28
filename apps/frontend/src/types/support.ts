export interface SupportEvent {
  support_event_id: string;
  project_id: string;
  type: "NOTE" | "INCIDENT" | "DECISION" | "ACTION";
  title: string;
  description: string;
  created_by: string;
  created_at: string;
}
