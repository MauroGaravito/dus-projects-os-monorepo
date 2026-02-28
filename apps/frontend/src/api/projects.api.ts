import { api } from "./axios";
import { PmvReadiness, Project } from "../types/project";

export interface CreateProjectInput {
  name: string;
  description: string;
  client_id: string;
  owner_id: string;
  estimated_budget_amount?: number;
  estimated_budget_currency?: string;
  created_by?: string;
}

export interface UpdateProjectInput {
  expected_duration_value?: number;
  expected_duration_unit?: string;
  estimated_budget_amount?: number;
  estimated_budget_currency?: string;
}

export async function listProjects(): Promise<Project[]> {
  const { data } = await api.get<Project[]>("/projects");
  return data;
}

export async function getProject(projectId: string): Promise<Project> {
  const { data } = await api.get<Project>(`/projects/${projectId}`);
  return data;
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const { data } = await api.post<Project>("/projects", input);
  return data;
}

export async function activateProject(projectId: string): Promise<Project> {
  const { data } = await api.post<Project>(`/projects/${projectId}/activate`);
  return data;
}

export async function holdProject(projectId: string, reason: string): Promise<Project> {
  const { data } = await api.post<Project>(`/projects/${projectId}/hold`, { reason });
  return data;
}

export async function resumeProject(projectId: string): Promise<Project> {
  const { data } = await api.post<Project>(`/projects/${projectId}/resume`);
  return data;
}

export async function cancelProject(projectId: string, reason: string): Promise<Project> {
  const { data } = await api.post<Project>(`/projects/${projectId}/cancel`, { reason });
  return data;
}

export async function closeProject(projectId: string, reason: string): Promise<Project> {
  const { data } = await api.post<Project>(`/projects/${projectId}/close`, { reason });
  return data;
}

export async function updateProject(projectId: string, input: UpdateProjectInput): Promise<Project> {
  const { data } = await api.patch<Project>(`/projects/${projectId}`, input);
  return data;
}

export async function getPmvReadiness(projectId: string): Promise<PmvReadiness> {
  const { data } = await api.get<PmvReadiness>(`/projects/${projectId}/pmv-readiness`);
  return data;
}
