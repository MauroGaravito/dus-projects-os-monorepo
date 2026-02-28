import { api } from "./axios";

export type DecisionStyle = "CONSERVATIVE" | "BALANCED" | "AGGRESSIVE";
export type Verbosity = "SHORT" | "STANDARD" | "DETAILED";

export interface AiProfile {
  id: string;
  name: string;
  description: string;
  tone: string;
  decision_style: DecisionStyle;
  risk_tolerance: number;
  verbosity: Verbosity;
  allowed_tools: string[];
  system_prompt_template: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpsertAiProfilePayload {
  name: string;
  description: string;
  tone: string;
  decision_style: DecisionStyle;
  risk_tolerance: number;
  verbosity: Verbosity;
  allowed_tools: string[];
  system_prompt_template: string;
  active?: boolean;
}

export async function listAiProfiles(): Promise<AiProfile[]> {
  const { data } = await api.get<AiProfile[]>("/ai-profiles");
  return data;
}

export async function createAiProfile(payload: UpsertAiProfilePayload): Promise<AiProfile> {
  const { data } = await api.post<AiProfile>("/ai-profiles", payload);
  return data;
}

export async function updateAiProfile(id: string, payload: UpsertAiProfilePayload): Promise<AiProfile> {
  const { data } = await api.put<AiProfile>(`/ai-profiles/${id}`, payload);
  return data;
}

export async function activateAiProfile(id: string): Promise<{ activated: boolean; id: string }> {
  const { data } = await api.post<{ activated: boolean; id: string }>(`/ai-profiles/${id}/activate`);
  return data;
}
