import { api } from "./axios";

export type SkillPhase = "IDEA" | "ANALYSIS" | "PMV" | "BUILD" | "SUPPORT";

export interface Skill {
  id: string;
  name: string;
  phase: SkillPhase;
  description: string;
  input_schema: Record<string, unknown>;
  output_schema: Record<string, unknown>;
  allowed_tools: string[];
  requires_user_approval: boolean;
  created_at: string;
  updated_at: string;
}

export interface SkillAuditLog {
  id: string;
  skill_id: string;
  project_id: string;
  phase: SkillPhase;
  inputs?: Record<string, unknown> | null;
  tools: string[];
  user_id?: string | null;
  user_approved: boolean;
  status: string;
  request_payload?: Record<string, unknown> | null;
  response_payload?: Record<string, unknown> | null;
  error_message?: string | null;
  duration_ms?: number | null;
  created_at: string;
  skill?: {
    id: string;
    name: string;
    phase: SkillPhase;
    description: string;
  };
}

export interface ExecuteSkillPayload {
  project_id: string;
  phase: SkillPhase;
  inputs?: Record<string, unknown>;
  tools?: string[];
  user_approved: boolean;
}

export interface ExecuteSkillResponse {
  skill_id: string;
  skill_name: string;
  phase: SkillPhase;
  output: Record<string, unknown>;
  audit_id: string;
}

export async function listSkills(phase: SkillPhase): Promise<Skill[]> {
  const { data } = await api.get<Skill[]>("/skills", { params: { phase } });
  return data;
}

export async function getSkill(id: string): Promise<Skill> {
  const { data } = await api.get<Skill>(`/skills/${id}`);
  return data;
}

export async function executeSkill(id: string, payload: ExecuteSkillPayload): Promise<ExecuteSkillResponse> {
  const { data } = await api.post<ExecuteSkillResponse>(`/skills/${id}/execute`, payload);
  return data;
}

export async function listSkillAudit(projectId: string, phase: SkillPhase): Promise<SkillAuditLog[]> {
  const { data } = await api.get<SkillAuditLog[]>("/skills/audit", {
    params: { project_id: projectId, phase },
  });
  return data;
}
