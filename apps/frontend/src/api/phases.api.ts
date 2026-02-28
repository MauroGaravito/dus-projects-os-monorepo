import { api } from "./axios";
import { Phase } from "../types/phase";

export async function activatePhase(phaseId: string): Promise<Phase> {
  const { data } = await api.post<Phase>(`/phases/${phaseId}/activate`);
  return data;
}

export async function completePhase(phaseId: string): Promise<Phase> {
  const { data } = await api.post<Phase>(`/phases/${phaseId}/complete`);
  return data;
}

export async function blockPhase(phaseId: string, reason: string): Promise<Phase> {
  const { data } = await api.post<Phase>(`/phases/${phaseId}/block`, { reason });
  return data;
}

export async function unblockPhase(phaseId: string, reason?: string): Promise<Phase> {
  const { data } = await api.post<Phase>(`/phases/${phaseId}/unblock`, reason ? { reason } : undefined);
  return data;
}

export async function updateIdeaPhase(
  phaseId: string,
  payload: { problem_statement?: string; initial_idea?: string; early_risks?: string },
): Promise<Phase> {
  const { data } = await api.patch<Phase>(`/phases/${phaseId}`, payload);
  return data;
}

export async function updatePhaseFields(
  phaseId: string,
  payload: {
    problem_statement?: string;
    initial_idea?: string;
    early_risks?: string;
    scope_definition?: string;
    in_scope?: string;
    out_of_scope?: string;
    acceptance_criteria?: string;
    pmv_deliverables?: string;
    approved_scope?: string;
    implementation_notes?: string;
    change_log?: string;
  },
): Promise<Phase> {
  const { data } = await api.patch<Phase>(`/phases/${phaseId}`, payload);
  return data;
}
