import { api } from "./axios";
import { SkillPhase } from "./skills.api";

export type MemoryType = "STRATEGIC" | "OPERATIONAL" | "CONVERSATIONAL";

export interface ProjectMemory {
  id: string;
  project_id: string;
  phase: SkillPhase;
  memory_type: MemoryType;
  content: Record<string, unknown>;
  summary: string;
  embedding_vector?: string | null;
  created_at: string;
  updated_at: string;
}

export async function listMemory(projectId: string, phase?: SkillPhase): Promise<ProjectMemory[]> {
  const { data } = await api.get<ProjectMemory[]>("/memory", {
    params: {
      project_id: projectId,
      phase,
    },
  });
  return data;
}

export async function createMemory(payload: {
  project_id: string;
  phase: SkillPhase;
  memory_type: MemoryType;
  content: Record<string, unknown>;
  summary?: string;
}): Promise<ProjectMemory> {
  const { data } = await api.post<ProjectMemory>("/memory", payload);
  return data;
}

export async function deleteMemory(id: string) {
  const { data } = await api.delete<{ deleted: boolean }>(`/memory/${id}`);
  return data;
}
