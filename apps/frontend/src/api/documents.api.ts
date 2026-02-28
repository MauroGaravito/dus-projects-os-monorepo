import { api } from "./axios";
import { Document } from "../types/document";

export async function listDocuments(projectId: string): Promise<Document[]> {
  const { data } = await api.get<Document[]>("/documents", {
    params: { project_id: projectId },
  });
  return data;
}
