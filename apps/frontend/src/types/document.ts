export interface Document {
  document_id: string;
  project_id: string;
  name: string;
  type: "CONTRACT" | "SPEC" | "DESIGN" | "REPORT" | "OTHER";
  description?: string | null;
  external_url?: string | null;
  created_by: string;
  created_at: string;
}
