import { api } from "./axios";

export interface Idea {
  idea_id: string;
  project_id: string;
  description: string;
  sources?: string[] | null;
  created_at?: string;
  updated_at?: string;
}

export interface IdeaPayload {
  description: string;
  sources?: string[];
}

export async function getIdea(projectId: string): Promise<Idea> {
  const response = await api.get<Idea>(`/projects/${projectId}/idea`);
  return response.data;
}

export async function createIdea(projectId: string, payload: IdeaPayload): Promise<Idea> {
  const response = await api.post<Idea>(`/projects/${projectId}/idea`, payload);
  return response.data;
}

export async function updateIdea(projectId: string, payload: IdeaPayload): Promise<Idea> {
  const response = await api.patch<Idea>(`/projects/${projectId}/idea`, payload);
  return response.data;
}
