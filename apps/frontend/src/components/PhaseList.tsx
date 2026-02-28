import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { getAnalysis } from "../api/analysis.api";
import { getErrorMessage } from "../api/axios";
import { Project } from "../types/project";
import { Approval } from "../types/approval";

interface PhaseListProps {
  project: Project;
  approvals?: Approval[];
  onActivate: (phaseId: string) => void;
  onComplete: (phaseId: string) => void;
  onBlock: (phaseId: string, reason: string) => void;
  onUnblock: (phaseId: string, reason?: string) => void;
  busy?: boolean;
}

export function PhaseList({ project, approvals, onActivate, onComplete, onBlock, onUnblock, busy }: PhaseListProps) {
  const [phaseId, setPhaseId] = useState("");
  const [reason, setReason] = useState("");
  const [analysisSummary, setAnalysisSummary] = useState<{
    requirements_summary?: string | null;
    technical_analysis?: string | null;
    risk_assessment?: string | null;
    cost_time_estimates?: string | null;
  } | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const phases = project.phases ?? [];
  const activePhase = phases.find((phase) => phase.status === "ACTIVE");
  const currentPhase = activePhase?.code ?? "-";
  const currentState = project.state;
  const selectedPhase = phases.find((phase) => phase.id === phaseId);
  const analysisPhase = phases.find((phase) => phase.code === "ANALYSIS");
  const goNoGoApproval = (approvals ?? []).find(
    (approval) =>
      approval.approval_type === "GO_NO_GO" &&
      approval.status === "APPROVED" &&
      (!analysisPhase || approval.phase_id === analysisPhase.id),
  );
  const requiresGoNoGo = selectedPhase?.code === "PMV" && activePhase?.code === "ANALYSIS";
  const goNoGoBlocked = requiresGoNoGo && !goNoGoApproval;
  const canActivatePhase = selectedPhase ? selectedPhase.status === "NOT_STARTED" : true;
  const isProjectActive = project.state === "ACTIVE";
  const isPhaseActionsDisabled = !isProjectActive;

  useEffect(() => {
    let isMounted = true;
    const loadAnalysis = async () => {
      if (selectedPhase?.code !== "ANALYSIS") {
        setAnalysisSummary(null);
        setAnalysisError(null);
        setAnalysisLoading(false);
        return;
      }
      setAnalysisLoading(true);
      try {
        const data = await getAnalysis(project.project_id);
        if (!isMounted) {
          return;
        }
        setAnalysisSummary({
          requirements_summary: data.requirements_summary,
          technical_analysis: data.technical_analysis,
          risk_assessment: data.risk_assessment,
          cost_time_estimates: data.cost_time_estimates,
        });
        setAnalysisError(null);
      } catch (err) {
        if (!isMounted) {
          return;
        }
        setAnalysisSummary(null);
        setAnalysisError(getErrorMessage(err));
      } finally {
        if (isMounted) {
          setAnalysisLoading(false);
        }
      }
    };
    loadAnalysis();
    return () => {
      isMounted = false;
    };
  }, [project.project_id, selectedPhase?.code]);

  const summaryFields =
    selectedPhase?.code === "ANALYSIS"
      ? [
          { label: "Requirements Summary", value: analysisSummary?.requirements_summary ?? "" },
          { label: "Technical Analysis", value: analysisSummary?.technical_analysis ?? "" },
          { label: "Risk Assessment", value: analysisSummary?.risk_assessment ?? "" },
          { label: "Cost / Time Estimates", value: analysisSummary?.cost_time_estimates ?? "" },
        ]
      : [
          { label: "Problem Statement", value: selectedPhase?.problem_statement ?? "" },
          { label: "Initial Idea", value: selectedPhase?.initial_idea ?? "" },
          { label: "Early Risks", value: selectedPhase?.early_risks ?? "" },
        ];
  const hasSummary = summaryFields.some((field) => field.value.trim());

  return (
    <Stack spacing={2} className="phase-control">
      <div className="phase-control__card">
        <div className="phase-control__header">
          <div>
            <Typography variant="subtitle1">Phase Control</Typography>
            <Typography color="text.secondary" className="phase-control__subtitle">
              Review phases, inspect summaries, and manage state transitions.
            </Typography>
          </div>
          <div className="phase-control__header-glow" />
        </div>

        {phases.length ? (
          <div className="phase-control__rail">
            {phases.map((phase) => {
              const statusClass = phase.status.toLowerCase();
              const isSelected = phase.id === phaseId;
              const isActive = phase.status === "ACTIVE";
              return (
                <button
                  key={phase.id}
                  type="button"
                  className={`phase-control__pill phase-control__pill--${statusClass} ${
                    isSelected ? "phase-control__pill--selected" : ""
                  } ${isActive ? "phase-control__pill--active" : ""}`.trim()}
                  onClick={() => setPhaseId(phase.id)}
                >
                  <span className="phase-control__pill-dot" />
                  <span className="phase-control__pill-text">{phase.code}</span>
                  <span className="phase-control__pill-meta">{phase.status.replace("_", " ")}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="phase-control__grid">
          <div className="phase-control__panel">
            <div className="phase-control__panel-title">Current Phase</div>
            <div className="phase-control__current">
              <div className="phase-control__current-badge">
                <div className="phase-control__badge-value">{currentPhase}</div>
                <div className="phase-control__badge-meta">{currentState}</div>
              </div>
              <div className="phase-control__stats">
                <div className="phase-control__stat">
                  <div className="phase-control__stat-label">Phase Start</div>
                  <div className="phase-control__stat-value">{project.phase_start_date ?? "-"}</div>
                </div>
                <div className="phase-control__stat">
                  <div className="phase-control__stat-label">Expected Duration</div>
                  <div className="phase-control__stat-value">
                    {project.expected_duration_value ?? "-"} {project.expected_duration_unit ?? ""}
                  </div>
                </div>
                <div className="phase-control__stat">
                  <div className="phase-control__stat-label">Time Status</div>
                  <div className="phase-control__stat-value">{project.time_status ?? "-"}</div>
                </div>
                <div className="phase-control__stat">
                  <div className="phase-control__stat-label">Project State</div>
                  <div className="phase-control__stat-value">{currentState}</div>
                </div>
              </div>
            </div>
          </div>

          {selectedPhase ? (
            <div className="phase-control__panel">
              <div className="phase-control__panel-title">Selected Phase Summary</div>
              <div className="phase-control__summary">
                <div className="phase-control__summary-meta">
                  {selectedPhase.code} · {selectedPhase.status.replace("_", " ")}
                </div>
                {analysisLoading ? <div className="phase-control__summary-note">Loading analysis summary...</div> : null}
                {analysisError ? <div className="phase-control__summary-note">{analysisError}</div> : null}
                {hasSummary ? (
                  summaryFields.map((field) => (
                    <div key={field.label} className="phase-control__summary-row">
                      <div className="phase-control__summary-label">{field.label}</div>
                      <div className="phase-control__summary-value">{field.value.trim()}</div>
                    </div>
                  ))
                ) : (
                  <div className="phase-control__summary-note">No summary data for this phase.</div>
                )}
              </div>
            </div>
          ) : null}

          <div className="phase-control__panel">
            <div className="phase-control__panel-title">Phase Actions</div>
            <div className="phase-control__actions">
              <FormControl disabled={isPhaseActionsDisabled}>
                <InputLabel id="phase-select-label">Phase</InputLabel>
                <Select
                  labelId="phase-select-label"
                  label="Phase"
                  value={phaseId}
                  onChange={(event) => setPhaseId(event.target.value)}
                >
                  {phases.map((phase) => (
                    <MenuItem key={phase.id} value={phase.id}>
                      {phase.code} · {phase.status.replace("_", " ")}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Reason (for block/unblock)"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                disabled={isPhaseActionsDisabled}
              />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <Button
                  variant="contained"
                  onClick={() => onActivate(phaseId)}
                  disabled={!phaseId.trim() || busy || isPhaseActionsDisabled || !canActivatePhase || goNoGoBlocked}
                >
                  Activate
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => onComplete(phaseId)}
                  disabled={!phaseId.trim() || busy || isPhaseActionsDisabled}
                >
                  Complete
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => onBlock(phaseId, reason)}
                  disabled={!phaseId.trim() || !reason.trim() || busy || isPhaseActionsDisabled}
                >
                  Block
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => onUnblock(phaseId, reason || undefined)}
                  disabled={!phaseId.trim() || busy || isPhaseActionsDisabled}
                >
                  Unblock
                </Button>
              </Stack>
            </div>
          </div>
        </div>

        {goNoGoBlocked ? (
          <Alert severity="warning" className="phase-control__notice">
            An approved GO / NO-GO decision is required to proceed.
          </Alert>
        ) : null}

        {!isProjectActive ? (
          <Alert severity="info" className="phase-control__notice">
            Project must be ACTIVE to manage phases. Activate or resume the project before using phase actions.
          </Alert>
        ) : null}
      </div>
    </Stack>
  );
}
