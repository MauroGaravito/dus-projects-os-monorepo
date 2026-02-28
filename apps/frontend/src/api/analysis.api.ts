import { api } from "./axios";

export interface Analysis {
  analysis_id: string;
  project_id: string;
  requirements_summary: string;
  technical_analysis: string;
  risk_assessment: string;
  cost_time_estimates: string;
  decision?: "PROCEED_TO_MVP" | "HOLD" | "CANCEL" | null;
  decision_summary?: string | null;
  confidence_level?: "LOW" | "MEDIUM" | "HIGH" | null;
  created_at?: string;
  updated_at?: string;
}

export interface AnalysisPayload {
  requirements_summary: string;
  technical_analysis: string;
  risk_assessment: string;
  cost_time_estimates: string;
  decision?: "PROCEED_TO_MVP" | "HOLD" | "CANCEL";
  decision_summary?: string;
  confidence_level?: "LOW" | "MEDIUM" | "HIGH";
}

export async function getAnalysis(projectId: string): Promise<Analysis> {
  const response = await api.get<Analysis>(`/projects/${projectId}/analysis`);
  return response.data;
}

export async function createAnalysis(projectId: string, payload: AnalysisPayload): Promise<Analysis> {
  const response = await api.post<Analysis>(`/projects/${projectId}/analysis`, payload);
  return response.data;
}

export async function updateAnalysis(projectId: string, payload: AnalysisPayload): Promise<Analysis> {
  const response = await api.patch<Analysis>(`/projects/${projectId}/analysis`, payload);
  return response.data;
}
