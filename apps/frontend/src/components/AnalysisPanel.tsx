import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Stack, TextField, Typography } from "@mui/material";
import axios from "axios";
import { ActionItem } from "./ActionItem";
import { AnalysisOutcomeCard } from "./AnalysisOutcomeCard";
import { Panel } from "./Panel";
import { StatBox } from "./StatBox";
import { TimeEntriesHistoryPanel } from "./TimeEntriesHistoryPanel";
import { getIdea } from "../api/idea.api";
import { getErrorMessage } from "../api/axios";
import { Analysis, createAnalysis, getAnalysis, updateAnalysis } from "../api/analysis.api";

interface AnalysisPanelProps {
  projectId: string;
  projectPhase: string;
  onAnalysisLoaded?: (analysis: Analysis | null) => void;
}

export function AnalysisPanel({ projectId, projectPhase, onAnalysisLoaded }: AnalysisPanelProps) {
  const [requirementsSummary, setRequirementsSummary] = useState("");
  const [technicalAnalysis, setTechnicalAnalysis] = useState("");
  const [riskAssessment, setRiskAssessment] = useState("");
  const [costTimeEstimates, setCostTimeEstimates] = useState("");
  const [decision, setDecision] = useState<"PROCEED_TO_MVP" | "HOLD" | "CANCEL">("PROCEED_TO_MVP");
  const [decisionSummary, setDecisionSummary] = useState("");
  const [confidenceLevel, setConfidenceLevel] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [analysisExists, setAnalysisExists] = useState(false);
  const [analysisSaving, setAnalysisSaving] = useState(false);
  const [analysisSaved, setAnalysisSaved] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [ideaOpen, setIdeaOpen] = useState(false);
  const [ideaLoading, setIdeaLoading] = useState(true);
  const [ideaError, setIdeaError] = useState<string | null>(null);
  const [ideaDescription, setIdeaDescription] = useState("");
  const [ideaSources, setIdeaSources] = useState<string[]>([]);

  const isEditable = projectPhase === "ANALYSIS";

  const markDirty = () => {
    if (analysisSaved) {
      setAnalysisSaved(false);
    }
  };

  const buildOutcomeSummary = () => {
    const sections = [
      { label: "Problem & Requirements", value: requirementsSummary },
      { label: "Technical Direction", value: technicalAnalysis },
      { label: "Risk & Constraints", value: riskAssessment },
      { label: "Cost & Time", value: costTimeEstimates },
    ];

    return sections
      .filter((section) => section.value.trim())
      .map((section) => `${section.label}:\n${section.value.trim()}`)
      .join("\n\n");
  };

  const loadAnalysis = useCallback(async (): Promise<Analysis | null> => {
    try {
      const data = await getAnalysis(projectId);
      setRequirementsSummary(data.requirements_summary ?? "");
      setTechnicalAnalysis(data.technical_analysis ?? "");
      setRiskAssessment(data.risk_assessment ?? "");
      setCostTimeEstimates(data.cost_time_estimates ?? "");
      setDecision((data.decision as "PROCEED_TO_MVP" | "HOLD" | "CANCEL") ?? "PROCEED_TO_MVP");
      setDecisionSummary(data.decision_summary ?? "");
      setConfidenceLevel((data.confidence_level as "LOW" | "MEDIUM" | "HIGH") ?? "MEDIUM");
      setAnalysisExists(true);
      setAnalysisSaved(true);
      setAnalysisError(null);
      onAnalysisLoaded?.(data);
      return data;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setAnalysisExists(false);
        setAnalysisSaved(false);
        setAnalysisError(null);
        onAnalysisLoaded?.(null);
        return null;
      }
      setAnalysisError(getErrorMessage(err));
    }
    onAnalysisLoaded?.(null);
    return null;
  }, [onAnalysisLoaded, projectId]);

  useEffect(() => {
    loadAnalysis();
  }, [loadAnalysis]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setIdeaLoading(true);
      try {
        const data = await getIdea(projectId);
        if (!isMounted) {
          return;
        }
        setIdeaDescription(data.description ?? "");
        setIdeaSources(Array.isArray(data.sources) ? data.sources : []);
        setIdeaError(null);
      } catch (err) {
        if (!isMounted) {
          return;
        }
        setIdeaError(getErrorMessage(err));
      } finally {
        if (isMounted) {
          setIdeaLoading(false);
        }
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [projectId]);

  const canSave = useMemo(() => {
    if (!isEditable) {
      return false;
    }
    return (
      requirementsSummary.trim() &&
      technicalAnalysis.trim() &&
      riskAssessment.trim() &&
      costTimeEstimates.trim()
    );
  }, [costTimeEstimates, isEditable, requirementsSummary, riskAssessment, technicalAnalysis]);

  const saveAnalysis = async (options?: { confirmOutcome?: boolean }) => {
    if (!isEditable) {
      setAnalysisError("Analysis is read-only until the project phase is ANALYSIS.");
      return;
    }
    if (!canSave) {
      setAnalysisError("Complete all required Analysis fields before saving.");
      return;
    }
    setAnalysisSaving(true);
    try {
      const hasOutcome = Boolean(decisionSummary.trim());
      const payload = {
        requirements_summary: requirementsSummary.trim(),
        technical_analysis: technicalAnalysis.trim(),
        risk_assessment: riskAssessment.trim(),
        cost_time_estimates: costTimeEstimates.trim(),
        decision: hasOutcome ? decision : undefined,
        decision_summary: hasOutcome ? decisionSummary.trim() : undefined,
        confidence_level: hasOutcome ? confidenceLevel : undefined,
      };
      await (analysisExists ? updateAnalysis(projectId, payload) : createAnalysis(projectId, payload));
      setAnalysisExists(true);
      setAnalysisSaved(true);
      setAnalysisError(null);
      await loadAnalysis();
      if (!decisionSummary.trim()) {
        const autoSummary = buildOutcomeSummary();
        if (autoSummary) {
          setDecisionSummary(autoSummary);
          markDirty();
        }
      }
    } catch (err) {
      setAnalysisError(getErrorMessage(err));
    } finally {
      setAnalysisSaving(false);
    }
  };

  return (
    <Panel>
      <Stack spacing={3}>
        <Stack spacing={0.5}>
          <Typography variant="subtitle1">Analysis Workspace</Typography>
          <Typography color="text.secondary">
            Focus the analysis into clear requirements, technical direction, and risk visibility.
          </Typography>
        </Stack>

        {analysisSaved ? (
          <Alert severity="success">Analysis saved.</Alert>
        ) : (
          <Alert severity="info">Working session - not saved yet.</Alert>
        )}
        {analysisError && <Alert severity="error">{analysisError}</Alert>}
        {!isEditable && (
          <Alert severity="warning">
            Analysis is read-only until the project phase is set to ANALYSIS.
          </Alert>
        )}

        <div className="analysis-snapshot">
          <div className="analysis-snapshot__header">
            <div>
              <Typography variant="subtitle2">Idea Snapshot</Typography>
              <Typography color="text.secondary">Read-only reference from the Idea phase.</Typography>
            </div>
            <Button variant="outlined" onClick={() => setIdeaOpen((prev) => !prev)} disabled={ideaLoading}>
              {ideaOpen ? "Hide Idea" : "View Idea"}
            </Button>
          </div>
          {ideaOpen ? (
            <Stack spacing={1}>
              {ideaError ? <Alert severity="warning">{ideaError}</Alert> : null}
              <Typography color="text.secondary">
                {ideaDescription || "No idea recorded."}
              </Typography>
              {ideaSources.length ? (
                <Stack spacing={0.5}>
                  {ideaSources.map((source) => (
                    <Typography key={source} color="text.secondary">
                      {source}
                    </Typography>
                  ))}
                </Stack>
              ) : null}
            </Stack>
          ) : null}
        </div>

        <div className="analysis-grid">
          <StatBox label="Phase Focus" value="ANALYSIS" meta="Working session" accent="info" />
          <StatBox label="Signal" value="Investigate" meta="Confirm assumptions" accent="warning" />
          <StatBox label="Risk Posture" value="Review" meta="Surface early risks" accent="danger" />
          <StatBox label="Decision Gate" value="Ready" meta="Prep for PMV" accent="success" />
        </div>

        <div className="analysis-board">
          <div className="analysis-column">
            <div className="analysis-column__title">Problem & Requirements</div>
            <TextField
              label="Requirements Summary"
              multiline
              minRows={4}
              value={requirementsSummary}
              onChange={(event) => {
                setRequirementsSummary(event.target.value);
                markDirty();
              }}
              disabled={!isEditable}
            />
          </div>
          <div className="analysis-column">
            <div className="analysis-column__title">Technical Direction</div>
            <TextField
              label="Technical Analysis"
              multiline
              minRows={4}
              value={technicalAnalysis}
              onChange={(event) => {
                setTechnicalAnalysis(event.target.value);
                markDirty();
              }}
              disabled={!isEditable}
            />
          </div>
          <div className="analysis-column">
            <div className="analysis-column__title">Risk & Constraints</div>
            <TextField
              label="Risk Assessment"
              multiline
              minRows={4}
              value={riskAssessment}
              onChange={(event) => {
                setRiskAssessment(event.target.value);
                markDirty();
              }}
              disabled={!isEditable}
            />
          </div>
          <div className="analysis-column">
            <div className="analysis-column__title">Cost & Time</div>
            <TextField
              label="Cost / Time Estimates"
              multiline
              minRows={4}
              value={costTimeEstimates}
              onChange={(event) => {
                setCostTimeEstimates(event.target.value);
                markDirty();
              }}
              disabled={!isEditable}
            />
          </div>
        </div>

        <div className="analysis-pulse">
          <ActionItem
            title="Define the analysis scope"
            meta="Keep it focused on the riskiest unknowns."
            status="info"
          />
          <ActionItem
            title="Capture technical options"
            meta="List feasible approaches and tradeoffs."
            status="info"
          />
          <ActionItem
            title="Surface blockers early"
            meta="Document risks before moving forward."
            status="warning"
          />
          <ActionItem
            title="Estimate effort and cost"
            meta="Rough ranges are enough for now."
            status="success"
          />
        </div>

        <AnalysisOutcomeCard
          decision={decision}
          summary={decisionSummary}
          confidence={confidenceLevel}
          confirmed={analysisSaved && Boolean(decisionSummary.trim())}
          confirmDisabled={analysisSaving || !decisionSummary.trim() || !canSave}
          disabled={!isEditable}
          onDecisionChange={(value) => {
            setDecision(value);
            markDirty();
          }}
          onSummaryChange={(value) => {
            setDecisionSummary(value);
            markDirty();
          }}
          onConfidenceChange={(value) => {
            setConfidenceLevel(value);
            markDirty();
          }}
          onConfirm={() => saveAnalysis({ confirmOutcome: true })}
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="flex-end">
          <Button variant="contained" onClick={() => saveAnalysis()} disabled={!canSave || analysisSaving}>
            Save Analysis
          </Button>
        </Stack>

        <TimeEntriesHistoryPanel projectId={projectId} phase="ANALYSIS" title="Analysis Time Entries" />
      </Stack>
    </Panel>
  );
}
