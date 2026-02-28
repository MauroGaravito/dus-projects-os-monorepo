import { api } from "./axios";

export interface BuildDashboard {
  progress_percentage: number;
  total_milestones: number;
  completed_milestones: number;
  active_risks: number;
  budget_spent: number;
  budget_remaining: number;
  change_request_count: number;
  last_activity_at: string;
}

export interface BuildInsights {
  execution_velocity_score: number;
  budget_risk_level: "LOW" | "MEDIUM" | "HIGH";
  milestone_delay_risk: "LOW" | "MEDIUM" | "HIGH";
  change_frequency_risk: "LOW" | "MEDIUM" | "HIGH";
  ai_summary: string;
  recommended_action: string;
}

export interface BuildReportDraft {
  stakeholder_update: string;
  executive_summary: string;
  risk_summary: string;
  change_log_summary: string;
}

export interface BuildRiskAnalysis {
  detected_risks: string[];
  impact_level: string;
  probability_estimate: number;
  mitigation_suggestions: string[];
}

export async function getBuildDashboard(projectId: string): Promise<BuildDashboard> {
  const { data } = await api.get<BuildDashboard>(`/build/${projectId}/dashboard`);
  return data;
}

export async function getBuildInsights(projectId: string): Promise<BuildInsights> {
  const { data } = await api.get<BuildInsights>(`/build/${projectId}/insights`);
  return data;
}

export async function createBuildReportDraft(projectId: string): Promise<BuildReportDraft> {
  const { data } = await api.post<BuildReportDraft>(`/build/${projectId}/report-draft`);
  return data;
}

export async function runBuildRiskAnalysis(projectId: string): Promise<BuildRiskAnalysis> {
  const { data } = await api.post<BuildRiskAnalysis>(`/build/${projectId}/risk-analysis`);
  return data;
}

export async function requestBuildClose(projectId: string) {
  const { data } = await api.post(`/build/${projectId}/close-request`);
  return data as { status: string; message: string };
}

export async function sendBuildCopilot(projectId: string, message: string) {
  const { data } = await api.post<{ response: string }>(`/build/${projectId}/copilot`, { message });
  return data;
}

