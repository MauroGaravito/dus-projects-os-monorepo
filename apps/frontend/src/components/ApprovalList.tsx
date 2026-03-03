import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { Approval } from "../types/approval";
import { getToken } from "../auth/auth.store";
import { listApprovals } from "../api/approvals.api";
import { getErrorMessage } from "../api/axios";

interface ApprovalListProps {
  defaultProjectId?: string;
  phases?: { id: string; code: string; status: string }[];
  projectSummary?: {
    description?: string | null;
    expected_duration_value?: number | null;
    expected_duration_unit?: string | null;
  };
  analysisSnapshot?: {
    requirements_summary?: string | null;
    technical_analysis?: string | null;
    risk_assessment?: string | null;
    cost_time_estimates?: string | null;
    decision_summary?: string | null;
  } | null;
  onCreate: (values: { project_id: string; phase_id: string; approval_type: string; requested_by?: string }) => Promise<void>;
  onRequest: (approvalId: string, values: { request_summary: string; snapshot_data: unknown; requested_by?: string }) => Promise<void>;
  onApprove: (approvalId: string, values: { decided_by: string; decision_comment?: string }) => Promise<void>;
  onReject: (approvalId: string, values: { decided_by: string; decision_comment: string }) => Promise<void>;
  onCancel: (approvalId: string) => Promise<void>;
  onApprovalsLoaded?: (approvals: Approval[]) => void;
  busy?: boolean;
}

type SnapshotFields = {
  scope: string;
  constraints: string;
  time_limit: string;
  expected_outcome: string;
};

const EMPTY_SNAPSHOT: SnapshotFields = {
  scope: "",
  constraints: "",
  time_limit: "",
  expected_outcome: "",
};

const APPROVAL_TYPE_LABELS: Record<string, string> = {
  GO_NO_GO: "Go / No-Go (Client approval to start BUILD)",
  SCOPE_APPROVAL: "Scope Approval",
  BUDGET_APPROVAL: "Budget Approval",
  FINAL_DELIVERY_APPROVAL: "Final Delivery Approval",
  CHANGE_REQUEST_APPROVAL: "Change Request",
};

const APPROVAL_TYPES_BY_PHASE: Record<string, { value: string; label: string }[]> = {
  PMV: [
    { value: "GO_NO_GO", label: "Go / No-Go (Client approval to start BUILD)" },
    { value: "SCOPE_APPROVAL", label: "Scope Approval" },
    { value: "BUDGET_APPROVAL", label: "Budget Approval" },
  ],
  BUILD: [
    { value: "FINAL_DELIVERY_APPROVAL", label: "Final Delivery Approval" },
    { value: "CHANGE_REQUEST_APPROVAL", label: "Change Request" },
  ],
};

const statusToChipColor = (status: string): "default" | "warning" | "success" | "error" => {
  switch (status) {
    case "REQUESTED":
      return "warning";
    case "APPROVED":
      return "success";
    case "REJECTED":
      return "error";
    default:
      return "default";
  }
};

const normalizeSnapshot = (snapshot: unknown): SnapshotFields => {
  if (!snapshot) {
    return { ...EMPTY_SNAPSHOT };
  }
  if (typeof snapshot === "string") {
    try {
      const parsed = JSON.parse(snapshot) as Record<string, unknown>;
      return normalizeSnapshot(parsed);
    } catch {
      return { ...EMPTY_SNAPSHOT };
    }
  }
  if (typeof snapshot !== "object") {
    return { ...EMPTY_SNAPSHOT };
  }
  const data = snapshot as Record<string, unknown>;
  const toText = (value: unknown) => (typeof value === "string" ? value : value == null ? "" : String(value));
  return {
    scope: toText(data.scope),
    constraints: toText(data.constraints),
    time_limit: toText(data.time_limit ?? data.timeLimit),
    expected_outcome: toText(data.expected_outcome ?? data.expectedOutcome),
  };
};

const getSnapshotSource = (approval: Approval): unknown =>
  approval.snapshot_data ??
  (approval as { snapshot?: unknown }).snapshot ??
  (approval as { snapshot_json?: unknown }).snapshot_json ??
  (approval as { context_snapshot?: unknown }).context_snapshot ??
  (approval as { request_snapshot?: unknown }).request_snapshot;

export function ApprovalList({
  defaultProjectId,
  phases,
  projectSummary,
  analysisSnapshot,
  onCreate,
  onRequest,
  onApprove,
  onReject,
  onCancel,
  onApprovalsLoaded,
  busy,
}: ApprovalListProps) {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [approvalsLoading, setApprovalsLoading] = useState(false);
  const [approvalsError, setApprovalsError] = useState<string | null>(null);
  const [projectId, setProjectId] = useState("");
  const [phaseId, setPhaseId] = useState("");
  const [approvalType, setApprovalType] = useState("");
  const [requestedBy, setRequestedBy] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null);

  const [requestSummary, setRequestSummary] = useState("");
  const [snapshotFields, setSnapshotFields] = useState<SnapshotFields>({ ...EMPTY_SNAPSHOT });
  const [requestBy, setRequestBy] = useState("");

  const [decidedBy, setDecidedBy] = useState("");
  const [decisionNote, setDecisionNote] = useState("");

  const phaseOptions = phases ?? [];

  const getUserIdFromToken = (): string | null => {
    const token = getToken();
    if (!token) {
      return null;
    }
    const payload = token.split(".")[1];
    if (!payload) {
      return null;
    }
    try {
      const decoded = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
      const data = JSON.parse(decoded) as { user_id?: string; sub?: string };
      return data.user_id ?? data.sub ?? null;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (!projectId && defaultProjectId) {
      setProjectId(defaultProjectId);
    }
  }, [defaultProjectId, projectId]);

  const loadApprovals = useCallback(async () => {
    if (!projectId.trim()) {
      return;
    }
    setApprovalsLoading(true);
    try {
      const data = await listApprovals(projectId.trim());
      setApprovals(data);
      onApprovalsLoaded?.(data);
      setApprovalsError(null);
    } catch (err) {
      setApprovalsError(getErrorMessage(err));
    } finally {
      setApprovalsLoading(false);
    }
  }, [onApprovalsLoaded, projectId]);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  const phaseLookup = useMemo(() => new Map(phaseOptions.map((phase) => [phase.id, phase])), [phaseOptions]);
  const prefillSnapshot = useMemo(() => {
    const ideaPhase = phaseOptions.find((phase) => phase.code === "IDEA");
    const expectedDuration =
      projectSummary?.expected_duration_value !== undefined && projectSummary?.expected_duration_value !== null
        ? `${projectSummary.expected_duration_value} ${projectSummary.expected_duration_unit ?? ""}`.trim()
        : "";

    const analysisAvailable = Boolean(
      analysisSnapshot?.requirements_summary ||
        analysisSnapshot?.technical_analysis ||
        analysisSnapshot?.risk_assessment ||
        analysisSnapshot?.cost_time_estimates,
    );
    const decisionGateAvailable = Boolean(analysisSnapshot?.decision_summary);
    const ideaAvailable = Boolean(ideaPhase?.problem_statement || ideaPhase?.initial_idea || ideaPhase?.early_risks);
    const projectAvailable = Boolean(projectSummary?.description || expectedDuration);

    if (analysisAvailable) {
      return {
        scope: analysisSnapshot?.requirements_summary ?? "",
        constraints: analysisSnapshot?.risk_assessment ?? "",
        time_limit: analysisSnapshot?.cost_time_estimates ?? "",
        expected_outcome: analysisSnapshot?.technical_analysis ?? "",
      };
    }

    if (decisionGateAvailable) {
      return {
        scope: "",
        constraints: "",
        time_limit: "",
        expected_outcome: analysisSnapshot?.decision_summary ?? "",
      };
    }

    if (ideaAvailable) {
      return {
        scope: ideaPhase?.problem_statement ?? "",
        constraints: ideaPhase?.early_risks ?? "",
        time_limit: "",
        expected_outcome: ideaPhase?.initial_idea ?? "",
      };
    }

    if (projectAvailable) {
      return {
        scope: projectSummary?.description ?? "",
        constraints: "",
        time_limit: expectedDuration,
        expected_outcome: "",
      };
    }

    return { ...EMPTY_SNAPSHOT };
  }, [analysisSnapshot, phaseOptions, projectSummary]);
  const selectedPhase = phaseOptions.find((phase) => phase.id === phaseId);
  const approvalTypeOptions = selectedPhase ? APPROVAL_TYPES_BY_PHASE[selectedPhase.code] ?? [] : [];
  const hasActiveApprovalForSelection = approvals.some(
    (approval) =>
      approval.phase_id === phaseId &&
      approval.approval_type === approvalType &&
      (approval.status === "DRAFT" || approval.status === "REQUESTED"),
  );

  useEffect(() => {
    if (!approvalType) {
      return;
    }
    const isAllowed = approvalTypeOptions.some((option) => option.value === approvalType);
    if (!isAllowed) {
      setApprovalType("");
    }
  }, [approvalType, approvalTypeOptions]);

  useEffect(() => {
    if (!requestedBy.trim()) {
      const userId = getUserIdFromToken();
      if (userId) {
        setRequestedBy(userId);
      }
    }
  }, [requestedBy]);

  const resetDetailState = () => {
    setSelectedApproval(null);
    setRequestSummary("");
    setSnapshotFields({ ...EMPTY_SNAPSHOT });
    setRequestBy("");
    setDecidedBy("");
    setDecisionNote("");
  };

  const isSnapshotEmpty = (snapshot: SnapshotFields) =>
    !snapshot.scope.trim() &&
    !snapshot.constraints.trim() &&
    !snapshot.time_limit.trim() &&
    !snapshot.expected_outcome.trim();

  const openDetail = (approval: Approval) => {
    setSelectedApproval(approval);
    const incomingRequestSummary = approval.request_summary ?? approval.request_notes ?? "";
    const snapshotSource = getSnapshotSource(approval);
    const snapshotFromApproval = normalizeSnapshot(snapshotSource);
    const resolvedRequestSummary =
      incomingRequestSummary.trim()
        ? incomingRequestSummary
        : "";
    const resolvedSnapshot =
      !isSnapshotEmpty(snapshotFromApproval) ? snapshotFromApproval : snapshotFromApproval;
    setRequestSummary(resolvedRequestSummary);
    if (approval.status === "DRAFT") {
      setSnapshotFields({
        scope: resolvedSnapshot.scope || prefillSnapshot.scope,
        constraints: resolvedSnapshot.constraints || prefillSnapshot.constraints,
        time_limit: resolvedSnapshot.time_limit || prefillSnapshot.time_limit,
        expected_outcome: resolvedSnapshot.expected_outcome || prefillSnapshot.expected_outcome,
      });
    } else {
      setSnapshotFields(resolvedSnapshot);
    }
    setRequestBy(approval.requested_by ?? "");
    setDecidedBy(approval.decided_by ?? "");
    setDecisionNote(approval.decision_comment ?? "");
    setDetailOpen(true);
  };

  useEffect(() => {
    if (!detailOpen) {
      resetDetailState();
    }
  }, [detailOpen]);

  useEffect(() => {
    if (!detailOpen) {
      return;
    }
    if (!requestBy.trim()) {
      const userId = getUserIdFromToken();
      if (userId) {
        setRequestBy(userId);
      }
    }
    if (!decidedBy.trim()) {
      const userId = getUserIdFromToken();
      if (userId) {
        setDecidedBy(userId);
      }
    }
  }, [detailOpen, decidedBy, requestBy]);

  const handleCreate = async () => {
    if (!projectId.trim() || !phaseId.trim() || !approvalType.trim()) {
      return;
    }
    await onCreate({
      project_id: projectId.trim(),
      phase_id: phaseId.trim(),
      approval_type: approvalType.trim(),
      requested_by: requestedBy.trim() || undefined,
    });
    setApprovalType("");
    setRequestedBy("");
    setCreateOpen(false);
    await loadApprovals();
  };

  const handleRequest = async () => {
    if (!selectedApproval || selectedApproval.status !== "DRAFT") {
      return;
    }
    if (!requestSummary.trim()) {
      return;
    }
    await onRequest(selectedApproval.approval_id, {
      request_summary: requestSummary.trim(),
      snapshot_data: {
        scope: snapshotFields.scope.trim(),
        constraints: snapshotFields.constraints.trim(),
        time_limit: snapshotFields.time_limit.trim(),
        expected_outcome: snapshotFields.expected_outcome.trim(),
      },
      requested_by: requestBy.trim() || undefined,
    });
    setDetailOpen(false);
    await loadApprovals();
  };

  const handleDecision = async (decision: "approve" | "reject") => {
    if (!selectedApproval || selectedApproval.status !== "REQUESTED") {
      return;
    }
    if (!decidedBy.trim() || !decisionNote.trim()) {
      return;
    }

    if (decision === "approve") {
      await onApprove(selectedApproval.approval_id, {
        decided_by: decidedBy.trim(),
        decision_comment: decisionNote.trim(),
      });
    } else {
      await onReject(selectedApproval.approval_id, {
        decided_by: decidedBy.trim(),
        decision_comment: decisionNote.trim(),
      });
    }
    setDetailOpen(false);
    await loadApprovals();
  };

  const handleCancel = async () => {
    if (!selectedApproval || selectedApproval.status !== "DRAFT") {
      return;
    }
    await onCancel(selectedApproval.approval_id);
    setDetailOpen(false);
    await loadApprovals();
  };

  const detailStatus = selectedApproval?.status ?? "";
  const detailPhase = selectedApproval ? phaseLookup.get(selectedApproval.phase_id) : undefined;
  const detailPhaseLabel = detailPhase ? detailPhase.code : selectedApproval?.phase_id ?? "";
  const detailTypeLabel = selectedApproval
    ? APPROVAL_TYPE_LABELS[selectedApproval.approval_type] ?? selectedApproval.approval_type
    : "";

  const snapshotReadOnly = detailStatus !== "DRAFT";
  const requestReadOnly = detailStatus !== "DRAFT";
  const decisionReadOnly = detailStatus !== "REQUESTED";
  const isSnapshotComplete =
    requestSummary.trim() &&
    snapshotFields.scope.trim() &&
    snapshotFields.constraints.trim() &&
    snapshotFields.time_limit.trim() &&
    snapshotFields.expected_outcome.trim();
  const missingFields =
    detailStatus === "DRAFT"
      ? [
          !requestSummary.trim() ? "Request Summary" : "",
          !snapshotFields.scope.trim() ? "Scope" : "",
          !snapshotFields.constraints.trim() ? "Constraints" : "",
          !snapshotFields.time_limit.trim() ? "Time Limit" : "",
          !snapshotFields.expected_outcome.trim() ? "Expected Outcome" : "",
        ].filter(Boolean)
      : [];

  return (
    <Stack spacing={2}>
      <Alert severity="info">
        Approvals are fetched from the backend for this project. Each approval must be requested and decided manually.
      </Alert>

      <Card variant="outlined">
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }} justifyContent="space-between">
            <Typography variant="subtitle1">Approvals</Typography>
            <Button variant="contained" onClick={() => setCreateOpen(true)} disabled={busy}>
              New Approval
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Divider />

      {approvalsLoading ? (
        <Typography color="text.secondary">Loading approvals...</Typography>
      ) : approvalsError ? (
        <Alert severity="warning">{approvalsError}</Alert>
      ) : approvals.length ? (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Approval ID</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Phase</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {approvals.map((approval) => {
              const phase = phaseLookup.get(approval.phase_id);
              const phaseLabel = phase ? phase.code : approval.phase_id;
              const approvalTypeLabel = APPROVAL_TYPE_LABELS[approval.approval_type] ?? approval.approval_type;
              const actionLabel =
                approval.status === "DRAFT"
                  ? "Request"
                  : approval.status === "REQUESTED"
                  ? "Decision"
                  : "View";
              return (
                <TableRow key={approval.approval_id} hover>
                  <TableCell>{approval.approval_id}</TableCell>
                  <TableCell>{approvalTypeLabel}</TableCell>
                  <TableCell>
                    <Chip label={approval.status} color={statusToChipColor(approval.status)} size="small" />
                  </TableCell>
                  <TableCell>{phaseLabel}</TableCell>
                  <TableCell align="right">
                    <Button size="small" variant="outlined" onClick={() => openDetail(approval)}>
                      {actionLabel}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <Typography color="text.secondary">No approvals found for this project.</Typography>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth className="approval-dialog">
        <DialogTitle>Create Approval</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }} className="approval-dialog__fields">
            <TextField
              label="Project ID"
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel id="approval-phase-label">Phase</InputLabel>
              <Select
                labelId="approval-phase-label"
                label="Phase"
                value={phaseId}
                onChange={(event) => setPhaseId(event.target.value)}
              >
                {phaseOptions.map((phase) => (
                  <MenuItem key={phase.id} value={phase.id}>
                    {phase.code} - {phase.status.replace("_", " ")}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel id="approval-type-label">Approval Type</InputLabel>
              <Select
                labelId="approval-type-label"
                label="Approval Type"
                value={approvalType}
                onChange={(event) => setApprovalType(event.target.value)}
                disabled={!phaseId.trim()}
              >
                {approvalTypeOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {phaseId.trim() && approvalType.trim() && hasActiveApprovalForSelection ? (
              <Alert severity="info">
                An active approval already exists for this phase and type. You can request or decide it instead.
              </Alert>
            ) : null}
            <TextField
              label="Requested By (optional)"
              value={requestedBy}
              onChange={(event) => setRequestedBy(event.target.value)}
              fullWidth
              InputProps={{ readOnly: true }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={!projectId.trim() || !phaseId.trim() || !approvalType.trim() || busy || hasActiveApprovalForSelection}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Stack spacing={0.5}>
            <Typography variant="subtitle1">Review & Decide</Typography>
            {selectedApproval ? (
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
                <Typography variant="caption" color="text.secondary">
                  {detailTypeLabel}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Phase: {detailPhaseLabel}
                </Typography>
                <Chip label={detailStatus} color={statusToChipColor(detailStatus)} size="small" />
              </Stack>
            ) : null}
          </Stack>
        </DialogTitle>
        <DialogContent>
          {selectedApproval ? (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Approval ID"
                value={selectedApproval.approval_id}
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Request Summary"
                value={requestSummary}
                onChange={(event) => setRequestSummary(event.target.value)}
                InputProps={{ readOnly: requestReadOnly }}
                required={!requestReadOnly}
              />
              {detailStatus !== "REQUESTED" ? (
                <>
                  <Divider />
                  <Typography variant="subtitle2">Context Snapshot</Typography>
                  <TextField
                    label="Scope"
                    value={snapshotFields.scope}
                    onChange={(event) => setSnapshotFields((prev) => ({ ...prev, scope: event.target.value }))}
                    InputProps={{ readOnly: snapshotReadOnly }}
                    multiline
                    minRows={2}
                  />
                  <TextField
                    label="Constraints"
                    value={snapshotFields.constraints}
                    onChange={(event) => setSnapshotFields((prev) => ({ ...prev, constraints: event.target.value }))}
                    InputProps={{ readOnly: snapshotReadOnly }}
                    multiline
                    minRows={2}
                  />
                  <TextField
                    label="Time Limit"
                    value={snapshotFields.time_limit}
                    onChange={(event) => setSnapshotFields((prev) => ({ ...prev, time_limit: event.target.value }))}
                    InputProps={{ readOnly: snapshotReadOnly }}
                  />
                  <TextField
                    label="Expected Outcome"
                    value={snapshotFields.expected_outcome}
                    onChange={(event) => setSnapshotFields((prev) => ({ ...prev, expected_outcome: event.target.value }))}
                    InputProps={{ readOnly: snapshotReadOnly }}
                    multiline
                    minRows={2}
                  />
                  {detailStatus === "DRAFT" && missingFields.length ? (
                    <Alert severity="info">
                      {`Complete before requesting: ${missingFields.join(", ")}.`}
                    </Alert>
                  ) : null}
                </>
              ) : null}

              {detailStatus === "DRAFT" ? (
                <Stack spacing={2}>
                  <Divider />
                  <Typography variant="subtitle2">Request Approval</Typography>
                  <TextField
                    label="Requested By (optional)"
                    value={requestBy}
                    onChange={(event) => setRequestBy(event.target.value)}
                  />
                </Stack>
              ) : null}

              {detailStatus === "REQUESTED" ? (
                <Stack spacing={2}>
                  <Divider />
                  <Typography variant="subtitle2">Review & Decide</Typography>
                  <Alert severity="warning">
                    This action represents client authorization and cannot be undone.
                  </Alert>
                  <TextField
                    label="Decided By"
                    value={decidedBy}
                    onChange={(event) => setDecidedBy(event.target.value)}
                    required
                  />
                  <TextField
                    label="Decision Note"
                    value={decisionNote}
                    onChange={(event) => setDecisionNote(event.target.value)}
                    required
                    multiline
                    minRows={3}
                  />
                </Stack>
              ) : null}

              {detailStatus === "APPROVED" || detailStatus === "REJECTED" ? (
                <Stack spacing={2}>
                  <Divider />
                  <Typography variant="subtitle2">Decision</Typography>
                  <TextField label="Decision" value={selectedApproval.decision ?? detailStatus} InputProps={{ readOnly: true }} />
                  <TextField
                    label="Decided By"
                    value={selectedApproval.decided_by ?? "-"}
                    InputProps={{ readOnly: true }}
                  />
                  <TextField
                    label="Decision Note"
                    value={selectedApproval.decision_comment ?? "-"}
                    InputProps={{ readOnly: true }}
                    multiline
                    minRows={3}
                  />
                </Stack>
              ) : null}
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailOpen(false)}>Close</Button>
          {selectedApproval?.status === "DRAFT" ? (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mr: 1 }}>
              <Tooltip title={missingFields.length ? `Missing: ${missingFields.join(", ")}` : ""} disableHoverListener={!missingFields.length}>
                <span>
                  <Button
                    variant="contained"
                    onClick={handleRequest}
                    disabled={busy || !isSnapshotComplete}
                  >
                    Request Approval
                  </Button>
                </span>
              </Tooltip>
              <Button variant="text" color="inherit" onClick={handleCancel} disabled={busy}>
                Cancel
              </Button>
            </Stack>
          ) : null}
          {selectedApproval?.status === "REQUESTED" ? (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mr: 1 }}>
              <Tooltip title={decisionReadOnly ? "Approval must be requested before a decision can be made." : ""}>
                <span>
                  <Button
                    variant="contained"
                    onClick={() => handleDecision("approve")}
                    disabled={busy || decisionReadOnly || !decidedBy.trim() || !decisionNote.trim()}
                  >
                    Approve
                  </Button>
                </span>
              </Tooltip>
              <Tooltip title={decisionReadOnly ? "Approval must be requested before a decision can be made." : ""}>
                <span>
                  <Button
                    variant="outlined"
                    color="error"
                    onClick={() => handleDecision("reject")}
                    disabled={busy || decisionReadOnly || !decidedBy.trim() || !decisionNote.trim()}
                  >
                    Reject
                  </Button>
                </span>
              </Tooltip>
            </Stack>
          ) : null}
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
