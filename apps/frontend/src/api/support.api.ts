import { api } from "./axios";
import { SupportEvent } from "../types/support";

export async function listSupportEvents(projectId: string): Promise<SupportEvent[]> {
  const { data } = await api.get<SupportEvent[]>("/support-events", {
    params: { project_id: projectId },
  });
  return data;
}
