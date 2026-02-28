import { api } from "./axios";

export interface TimeEntry {
  time_entry_id: string;
  project_id: string;
  phase: string;
  hours: number;
  note?: string | null;
  created_at: string;
  created_by: string;
}

export interface CreateTimeEntryInput {
  hours: number;
  note?: string;
}

export async function listTimeEntries(projectId: string, phase?: string): Promise<TimeEntry[]> {
  const params = phase ? { phase } : undefined;
  const { data } = await api.get<TimeEntry[]>(`/projects/${projectId}/time-entries`, { params });
  return data;
}

export async function createTimeEntry(projectId: string, input: CreateTimeEntryInput): Promise<TimeEntry> {
  const { data } = await api.post<TimeEntry>(`/projects/${projectId}/time-entries`, input);
  return data;
}
