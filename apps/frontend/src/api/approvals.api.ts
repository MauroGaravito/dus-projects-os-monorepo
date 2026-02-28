import { api } from "./axios";
import { Approval } from "../types/approval";

export interface CreateApprovalInput {
  project_id: string;
  phase_id: string;
  approval_type: string;
  requested_by?: string;
}

export interface RequestApprovalInput {
  request_summary: string;
  snapshot_data: unknown;
  requested_by?: string;
}

export interface DecisionInput {
  decided_by: string;
  decision_comment?: string;
}

export async function createApproval(input: CreateApprovalInput): Promise<Approval> {
  const { data } = await api.post<Approval>("/approvals", input);
  return data;
}

export async function requestApproval(approvalId: string, input: RequestApprovalInput): Promise<Approval> {
  const { data } = await api.post<Approval>(`/approvals/${approvalId}/request`, input);
  return data;
}

export async function approveApproval(approvalId: string, input: DecisionInput): Promise<Approval> {
  const { data } = await api.post<Approval>(`/approvals/${approvalId}/approve`, input);
  return data;
}

export async function rejectApproval(approvalId: string, input: DecisionInput & { decision_comment: string }): Promise<Approval> {
  const { data } = await api.post<Approval>(`/approvals/${approvalId}/reject`, input);
  return data;
}

export async function cancelApproval(approvalId: string, reason?: string): Promise<Approval> {
  const { data } = await api.post<Approval>(`/approvals/${approvalId}/cancel`, reason ? { reason } : undefined);
  return data;
}

export async function listApprovals(projectId: string, phaseId?: string): Promise<Approval[]> {
  const { data } = await api.get<Approval[]>("/approvals", {
    params: {
      project_id: projectId,
      phase_id: phaseId,
    },
  });
  return data;
}
