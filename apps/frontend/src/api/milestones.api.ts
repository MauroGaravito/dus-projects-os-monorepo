import { api } from "./axios";
import { Milestone } from "../types/milestone";

export interface CreateMilestoneInput {
  project_id: string;
  phase_id: string;
  phase_type: string;
  name: string;
  description?: string;
  target_date?: string;
  notes?: string;
}

export async function listMilestones(projectId: string): Promise<Milestone[]> {
  const { data } = await api.get<Milestone[]>("/milestones", {
    params: { project_id: projectId },
  });
  return data;
}

export async function createMilestone(input: CreateMilestoneInput): Promise<Milestone> {
  const { data } = await api.post<Milestone>("/milestones", input);
  return data;
}

export interface UpdateMilestoneInput {
  name?: string;
  description?: string;
  target_date?: string;
  notes?: string;
  phase_id?: string;
}

export async function updateMilestone(milestoneId: string, input: UpdateMilestoneInput): Promise<Milestone> {
  const { data } = await api.patch<Milestone>(`/milestones/${milestoneId}`, input);
  return data;
}

export async function completeMilestone(milestoneId: string, notes?: string): Promise<Milestone> {
  const { data } = await api.post<Milestone>(
    `/milestones/${milestoneId}/complete`,
    notes ? { completion_notes: notes } : undefined,
  );
  return data;
}

export async function blockMilestone(milestoneId: string, reason: string): Promise<Milestone> {
  const { data } = await api.post<Milestone>(`/milestones/${milestoneId}/block`, { reason });
  return data;
}

export async function unblockMilestone(milestoneId: string): Promise<Milestone> {
  const { data } = await api.post<Milestone>(`/milestones/${milestoneId}/unblock`);
  return data;
}
