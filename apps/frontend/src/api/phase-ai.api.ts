import { api } from "./axios";

export type AiPhase = "IDEA" | "ANALYSIS" | "PMV" | "BUILD" | "SUPPORT";

export interface PhaseAiTool {
  id: string;
  label: string;
  status: string;
  requires_user_approval: boolean;
  operations: string[];
}

export interface PhaseAiCapabilities {
  phase: AiPhase;
  llm_profile: string;
  user_must_approve_actions: boolean;
  tools: PhaseAiTool[];
}

export interface PhaseAiContext {
  phase: AiPhase;
  cumulative_context: Record<string, unknown>;
}

export interface PhaseAiAssistRequest {
  phase: AiPhase;
  prompt: string;
  approved_tools?: string[];
  user_approval: boolean;
}

export interface PhaseAiAssistResponse {
  phase: AiPhase;
  approved_tools: string[];
  user_approval: boolean;
  response: string;
}

export async function getPhaseAiCapabilities(projectId: string, phase: AiPhase): Promise<PhaseAiCapabilities> {
  const { data } = await api.get<PhaseAiCapabilities>(`/ai/phases/${projectId}/capabilities`, {
    params: { phase },
  });
  return data;
}

export async function getPhaseAiContext(projectId: string, phase: AiPhase): Promise<PhaseAiContext> {
  const { data } = await api.get<PhaseAiContext>(`/ai/phases/${projectId}/context`, {
    params: { phase },
  });
  return data;
}

export async function assistPhaseAi(
  projectId: string,
  body: PhaseAiAssistRequest,
): Promise<PhaseAiAssistResponse> {
  const { data } = await api.post<PhaseAiAssistResponse>(`/ai/phases/${projectId}/assist`, body);
  return data;
}
