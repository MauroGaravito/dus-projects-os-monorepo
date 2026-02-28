import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Container,
  CircularProgress,
  FormControlLabel,
  Grid,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  activateProject,
  cancelProject,
  getPmvReadiness,
  getProject,
  holdProject,
  resumeProject,
  updateProject,
} from "../api/projects.api";
import { completePhase, activatePhase, updatePhaseFields } from "../api/phases.api";
import { createIdea, getIdea, updateIdea } from "../api/idea.api";
import { createAnalysis, getAnalysis, updateAnalysis } from "../api/analysis.api";
import {
  assistPhaseAi,
  getPhaseAiCapabilities,
  getPhaseAiContext,
  PhaseAiCapabilities,
  PhaseAiContext,
  AiPhase,
} from "../api/phase-ai.api";
import {
  approveApproval,
  createApproval,
  listApprovals,
  rejectApproval,
  requestApproval,
} from "../api/approvals.api";
import { clearToken, getToken } from "../auth/auth.store";
import { Approval } from "../types/approval";
import { PmvReadiness, Project } from "../types/project";
import { getErrorMessage } from "../api/axios";
import { SkillPanelByPhase } from "../components/SkillPanelByPhase";
import { SkillPhase } from "../api/skills.api";
import { MemoryViewer } from "../components/MemoryViewer";
import { AiProfilePanel } from "../components/AiProfilePanel";

function getUserIdFromToken() {
  const token = getToken();
  if (!token) return "";
  const payload = token.split(".")[1];
  if (!payload) return "";
  try {
    const decoded = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const parsed = JSON.parse(decoded) as { sub?: string; user_id?: string };
    return parsed.sub ?? parsed.user_id ?? "";
  } catch {
    return "";
  }
}

function GaugeWidget({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  const bounded = Math.max(0, Math.min(value, max));
  const percent = Math.round((bounded / max) * 100);
  return (
    <Card variant="outlined">
      <CardContent>
        <Stack alignItems="center" spacing={1}>
          <Box sx={{ position: "relative", display: "inline-flex" }}>
            <CircularProgress
              variant="determinate"
              value={100}
              size={112}
              thickness={4}
              sx={{ color: "rgba(148,163,184,0.24)", position: "absolute", left: 0 }}
            />
            <CircularProgress
              variant="determinate"
              value={percent}
              size={112}
              thickness={4}
              sx={{ color: "info.main" }}
            />
            <Box
              sx={{
                top: 0,
                left: 0,
                bottom: 0,
                right: 0,
                position: "absolute",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Typography variant="h6">{percent}%</Typography>
            </Box>
          </Box>
          <Typography color="text.secondary" variant="body2">
            {label}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function ProjectDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = id ?? "";
  const currentView = searchParams.get("view") ?? "overview";
  const currentUserId = getUserIdFromToken();

  const [project, setProject] = useState<Project | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [readiness, setReadiness] = useState<PmvReadiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [holdReason, setHoldReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");

  const [ideaDescription, setIdeaDescription] = useState("");
  const [problemStatement, setProblemStatement] = useState("");
  const [initialIdea, setInitialIdea] = useState("");
  const [earlyRisks, setEarlyRisks] = useState("");

  const [requirementsSummary, setRequirementsSummary] = useState("");
  const [technicalAnalysis, setTechnicalAnalysis] = useState("");
  const [riskAssessment, setRiskAssessment] = useState("");
  const [costTimeEstimates, setCostTimeEstimates] = useState("");
  const [analysisDecision, setAnalysisDecision] = useState<"PROCEED_TO_MVP" | "HOLD" | "CANCEL">(
    "PROCEED_TO_MVP",
  );
  const [decisionSummary, setDecisionSummary] = useState("");
  const [confidenceLevel, setConfidenceLevel] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");

  const [durationValue, setDurationValue] = useState("");
  const [durationUnit, setDurationUnit] = useState("weeks");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetCurrency, setBudgetCurrency] = useState("USD");
  const [scopeDefinition, setScopeDefinition] = useState("");
  const [inScope, setInScope] = useState("");
  const [outOfScope, setOutOfScope] = useState("");
  const [acceptanceCriteria, setAcceptanceCriteria] = useState("");
  const [pmvDeliverables, setPmvDeliverables] = useState("");

  const [approvalType, setApprovalType] = useState("GO_NO_GO");
  const [aiPhase, setAiPhase] = useState<AiPhase>("IDEA");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiUserApproval, setAiUserApproval] = useState(false);
  const [aiSelectedTools, setAiSelectedTools] = useState<string[]>([]);
  const [aiCapabilities, setAiCapabilities] = useState<PhaseAiCapabilities | null>(null);
  const [aiContext, setAiContext] = useState<PhaseAiContext | null>(null);
  const [aiResponse, setAiResponse] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const phases =
    project?.phases?.filter((phase) => ["IDEA", "ANALYSIS", "PMV", "BUILD", "SUPPORT"].includes(phase.code)) ??
    [];
  const ideaPhase = phases.find((phase) => phase.code === "IDEA");
  const analysisPhase = phases.find((phase) => phase.code === "ANALYSIS");
  const pmvPhase = phases.find((phase) => phase.code === "PMV");
  const buildPhase = phases.find((phase) => phase.code === "BUILD");
  const selectedApprovalPhaseId =
    approvalType === "GO_NO_GO"
      ? analysisPhase?.id
      : approvalType.includes("SCOPE") || approvalType.includes("BUDGET")
        ? pmvPhase?.id
        : approvalType.includes("FINAL") || approvalType.includes("CHANGE")
          ? buildPhase?.id
          : undefined;
  const hasApprovedSelectedApproval = Boolean(
    selectedApprovalPhaseId &&
      approvals.some(
        (approval) =>
          approval.phase_id === selectedApprovalPhaseId &&
          approval.approval_type === approvalType &&
          approval.status === "APPROVED",
      ),
  );
  const hasActiveSelectedApproval = Boolean(
    selectedApprovalPhaseId &&
      approvals.some(
        (approval) =>
          approval.phase_id === selectedApprovalPhaseId &&
          approval.approval_type === approvalType &&
          (approval.status === "DRAFT" || approval.status === "REQUESTED"),
      ),
  );

  const loadAll = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [projectData, approvalsData, readinessData, ideaData, analysisData] = await Promise.all([
        getProject(projectId),
        listApprovals(projectId),
        getPmvReadiness(projectId),
        getIdea(projectId).catch(() => null),
        getAnalysis(projectId).catch(() => null),
      ]);

      setProject(projectData);
      const projectPhase = (projectData.phase as AiPhase | undefined) ?? "IDEA";
      if (["IDEA", "ANALYSIS", "PMV", "BUILD", "SUPPORT"].includes(projectPhase)) {
        setAiPhase(projectPhase);
      }
      setApprovals(approvalsData);
      setReadiness(readinessData);

      setIdeaDescription(ideaData?.description ?? "");
      const ideaPhaseData = projectData.phases?.find((phase) => phase.code === "IDEA");
      setProblemStatement(ideaPhaseData?.problem_statement ?? "");
      setInitialIdea(ideaPhaseData?.initial_idea ?? "");
      setEarlyRisks(ideaPhaseData?.early_risks ?? "");

      setRequirementsSummary(analysisData?.requirements_summary ?? "");
      setTechnicalAnalysis(analysisData?.technical_analysis ?? "");
      setRiskAssessment(analysisData?.risk_assessment ?? "");
      setCostTimeEstimates(analysisData?.cost_time_estimates ?? "");
      setAnalysisDecision((analysisData?.decision as "PROCEED_TO_MVP" | "HOLD" | "CANCEL") ?? "PROCEED_TO_MVP");
      setDecisionSummary(analysisData?.decision_summary ?? "");
      setConfidenceLevel((analysisData?.confidence_level as "LOW" | "MEDIUM" | "HIGH") ?? "MEDIUM");

      setDurationValue(projectData.expected_duration_value ? String(projectData.expected_duration_value) : "");
      setDurationUnit(projectData.expected_duration_unit?.toLowerCase() ?? "weeks");
      setBudgetAmount(projectData.estimated_budget_amount ? String(projectData.estimated_budget_amount) : "");
      setBudgetCurrency(projectData.estimated_budget_currency ?? "USD");

      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [projectId]);

  useEffect(() => {
    const loadPmvFields = async () => {
      if (!pmvPhase?.id) return;
      try {
        const projectData = await getProject(projectId);
        const phase = projectData.phases?.find((item) => item.id === pmvPhase.id);
        if (phase) {
          setScopeDefinition(phase.scope_definition ?? "");
          setInScope(phase.in_scope ?? "");
          setOutOfScope(phase.out_of_scope ?? "");
          setAcceptanceCriteria(phase.acceptance_criteria ?? "");
          setPmvDeliverables(phase.pmv_deliverables ?? "");
        }
      } catch {
        // ignore transient refresh failures
      }
    };
    loadPmvFields();
  }, [projectId, pmvPhase?.id]);

  useEffect(() => {
    const loadPhaseAiData = async () => {
      if (!projectId) return;
      setAiLoading(true);
      try {
        const [capabilities, context] = await Promise.all([
          getPhaseAiCapabilities(projectId, aiPhase),
          getPhaseAiContext(projectId, aiPhase),
        ]);
        setAiCapabilities(capabilities);
        setAiContext(context);
        setAiSelectedTools([]);
      } catch (err) {
        setAiCapabilities(null);
        setAiContext(null);
        setError(getErrorMessage(err));
      } finally {
        setAiLoading(false);
      }
    };
    loadPhaseAiData();
  }, [projectId, aiPhase]);

  const withAction = async (fn: () => Promise<void>, okMessage: string) => {
    setBusy(true);
    setSuccess(null);
    try {
      await fn();
      await loadAll();
      setSuccess(okMessage);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    clearToken();
    navigate("/login", { replace: true });
  };

  const handleSaveIdea = () =>
    withAction(async () => {
      if (!projectId || !ideaPhase?.id) return;
      const payload = { description: ideaDescription };
      try {
        await updateIdea(projectId, payload);
      } catch {
        await createIdea(projectId, payload);
      }
      await updatePhaseFields(ideaPhase.id, {
        problem_statement: problemStatement,
        initial_idea: initialIdea,
        early_risks: earlyRisks,
      });
    }, "IDEA updated");

  const handleSaveAnalysis = () =>
    withAction(async () => {
      const payload = {
        requirements_summary: requirementsSummary,
        technical_analysis: technicalAnalysis,
        risk_assessment: riskAssessment,
        cost_time_estimates: costTimeEstimates,
        decision: analysisDecision,
        decision_summary: decisionSummary,
        confidence_level: confidenceLevel,
      };
      try {
        await updateAnalysis(projectId, payload);
      } catch {
        await createAnalysis(projectId, payload);
      }
    }, "ANALYSIS updated");

  const handleSavePmvSetup = () =>
    withAction(async () => {
      if (!pmvPhase?.id) return;
      await updateProject(projectId, {
        expected_duration_value: Number(durationValue),
        expected_duration_unit: durationUnit,
        estimated_budget_amount: Number(budgetAmount),
        estimated_budget_currency: budgetCurrency,
      });
      await updatePhaseFields(pmvPhase.id, {
        scope_definition: scopeDefinition,
        in_scope: inScope,
        out_of_scope: outOfScope,
        acceptance_criteria: acceptanceCriteria,
        pmv_deliverables: pmvDeliverables,
      });
    }, "PMV setup updated");

  const handleCreateApproval = () =>
    withAction(async () => {
      const phaseId = selectedApprovalPhaseId;
      if (!phaseId) throw new Error("Selected approval type is not valid for current phases.");
      if (hasApprovedSelectedApproval) {
        throw new Error("This approval type is already approved for the selected phase.");
      }
      if (hasActiveSelectedApproval) {
        throw new Error("An active draft/request approval already exists for this type.");
      }
      await createApproval({
        project_id: projectId,
        phase_id: phaseId,
        approval_type: approvalType,
        requested_by: currentUserId || undefined,
      });
    }, "Approval created");

  const handleRequestScopeApproval = () =>
    withAction(async () => {
      if (!pmvPhase?.id || !readiness) return;
      let scopeApproval = approvals.find(
        (approval) => approval.phase_id === pmvPhase.id && approval.approval_type === "SCOPE_APPROVAL",
      );
      if (!scopeApproval) {
        scopeApproval = await createApproval({
          project_id: projectId,
          phase_id: pmvPhase.id,
          approval_type: "SCOPE_APPROVAL",
          requested_by: currentUserId || undefined,
        });
      }
      if (scopeApproval.status === "DRAFT") {
        await requestApproval(scopeApproval.approval_id, {
          request_summary: "Requesting scope approval for PMV completion gate.",
          requested_by: currentUserId || undefined,
          snapshot_data: {
            score: readiness.score,
            missing_items: readiness.missing_items,
          },
        });
      }
    }, "Scope approval requested");

  const handleCompletePmv = () =>
    withAction(async () => {
      if (!pmvPhase?.id) return;
      await completePhase(pmvPhase.id);
    }, "PMV phase completed");

  const handleStartBuild = () =>
    withAction(async () => {
      if (!buildPhase?.id) return;
      await activatePhase(buildPhase.id);
      navigate(`/projects/${projectId}/build`);
    }, "BUILD phase started");

  const toggleAiTool = (toolId: string) => {
    setAiSelectedTools((current) =>
      current.includes(toolId) ? current.filter((item) => item !== toolId) : [...current, toolId],
    );
  };

  const handleAiAssist = () =>
    withAction(async () => {
      if (!projectId) return;
      if (!aiPrompt.trim()) throw new Error("Write a prompt for AI assistance.");
      if (!aiUserApproval) throw new Error("You must explicitly approve AI action first.");
      const result = await assistPhaseAi(projectId, {
        phase: aiPhase,
        prompt: aiPrompt.trim(),
        approved_tools: aiSelectedTools,
        user_approval: aiUserApproval,
      });
      setAiResponse(result.response);
    }, "AI assistance generated");

  const canSaveIdea = Boolean(ideaDescription.trim() && problemStatement.trim() && initialIdea.trim() && earlyRisks.trim());
  const canSaveAnalysis = Boolean(
    requirementsSummary.trim() &&
      technicalAnalysis.trim() &&
      riskAssessment.trim() &&
      costTimeEstimates.trim(),
  );
  const canSavePmv = Boolean(
    durationValue.trim() &&
      durationUnit.trim() &&
      budgetAmount.trim() &&
      budgetCurrency.trim() &&
      pmvPhase?.id,
  );
  const canAskAi = Boolean(aiPrompt.trim() && aiUserApproval);
  const currentSkillPhase = (["IDEA", "ANALYSIS", "PMV", "BUILD", "SUPPORT"].includes(project?.phase ?? "")
    ? (project?.phase ?? "IDEA")
    : "IDEA") as SkillPhase;

  const projectState = project?.state ?? "";
  const canActivateProject = projectState === "DRAFT";
  const canHoldProject = projectState === "ACTIVE";
  const canResumeProject = projectState === "ON_HOLD";
  const canCancelProject = projectState === "ACTIVE" || projectState === "ON_HOLD";

  const sortedApprovals = useMemo(
    () =>
      [...approvals]
        .filter((approval) => approval.status !== "CANCELLED")
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [approvals],
  );

  const switchView = (view: "overview" | "governance" | "approvals" | "ai") => {
    setSearchParams({ view });
  };

  if (loading) {
    return (
      <Container sx={{ py: 4 }}>
        <Typography>Loading project...</Typography>
      </Container>
    );
  }

  if (!project) {
    return (
      <Container sx={{ py: 4 }}>
        <Alert severity="error">Project not found.</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="space-between">
          <Button variant="text" onClick={() => navigate("/projects")}>
            Back to Projects
          </Button>
          <Button variant="outlined" onClick={handleLogout}>
            Logout
          </Button>
        </Stack>

        <Typography variant="h4">{project.name}</Typography>
        <Typography color="text.secondary">
          {project.project_code} | State: {project.state} | Phase: {project.phase}
        </Typography>

        {error && <Alert severity="error">{error}</Alert>}
        {success && <Alert severity="success">{success}</Alert>}

        <Grid container spacing={2}>
          <Grid item xs={12} md={3}>
            <GaugeWidget label="PMV Readiness" value={readiness?.score ?? 0} />
          </Grid>
          <Grid item xs={12} md={3}>
            <Card variant="outlined">
              <CardContent>
                <Typography color="text.secondary" variant="body2">Project State</Typography>
                <Typography variant="h5">{project.state}</Typography>
                <Typography color="text.secondary" variant="body2">Phase {project.phase}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card variant="outlined">
              <CardContent>
                <Typography color="text.secondary" variant="body2">Approvals</Typography>
                <Typography variant="h5">{sortedApprovals.length}</Typography>
                <Typography color="text.secondary" variant="body2">
                  Requested: {sortedApprovals.filter((a) => a.status === "REQUESTED").length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card variant="outlined">
              <CardContent>
                <Typography color="text.secondary" variant="body2">Active View</Typography>
                <Typography variant="h6" sx={{ textTransform: "capitalize" }}>{currentView}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card variant="outlined" sx={{ display: currentView === "overview" ? "block" : "none" }}>
          <CardContent>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
              <Button variant={currentView === "overview" ? "contained" : "outlined"} onClick={() => switchView("overview")}>Overview</Button>
              <Button variant={currentView === "governance" ? "contained" : "outlined"} onClick={() => switchView("governance")}>Governance</Button>
              <Button variant={currentView === "approvals" ? "contained" : "outlined"} onClick={() => switchView("approvals")}>Approvals</Button>
              <Button variant={currentView === "ai" ? "contained" : "outlined"} onClick={() => switchView("ai")}>AI Control</Button>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ display: currentView === "overview" ? "block" : "none" }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6">Project Actions</Typography>
              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <Button disabled={!canActivateProject || busy} onClick={() => withAction(() => activateProject(projectId).then(() => Promise.resolve()), "Project activated")} variant="contained">
                  Activate
                </Button>
                <TextField label="Hold reason" value={holdReason} onChange={(e) => setHoldReason(e.target.value)} size="small" />
                <Button
                  disabled={!canHoldProject || !holdReason.trim() || busy}
                  onClick={() => withAction(() => holdProject(projectId, holdReason), "Project on hold")}
                  variant="outlined"
                >
                  Hold
                </Button>
                <Button
                  disabled={!canResumeProject || busy}
                  onClick={() => withAction(() => resumeProject(projectId), "Project resumed")}
                  variant="outlined"
                >
                  Resume
                </Button>
                <TextField label="Cancel reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} size="small" />
                <Button
                  disabled={!canCancelProject || !cancelReason.trim() || busy}
                  onClick={() => withAction(() => cancelProject(projectId, cancelReason), "Project cancelled")}
                  color="error"
                  variant="outlined"
                >
                  Cancel
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ display: currentView === "ai" ? "block" : "none" }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6">Phase Transitions</Typography>
              {phases.map((phase) => (
                <Stack key={phase.id} direction={{ xs: "column", md: "row" }} spacing={1} alignItems={{ md: "center" }}>
                  <Typography sx={{ minWidth: 120 }}>
                    {phase.code} ({phase.status})
                  </Typography>
                  <Button disabled={busy || phase.status !== "NOT_STARTED"} onClick={() => withAction(() => activatePhase(phase.id).then(() => Promise.resolve()), `${phase.code} activated`)}>
                    Activate
                  </Button>
                  <Button disabled={busy || phase.status !== "ACTIVE"} onClick={() => withAction(() => completePhase(phase.id).then(() => Promise.resolve()), `${phase.code} completed`)}>
                    Complete
                  </Button>
                  {phase.code === "BUILD" && phase.status === "ACTIVE" ? (
                    <Button variant="outlined" onClick={() => navigate(`/projects/${projectId}/build`)}>
                      Open Workspace
                    </Button>
                  ) : null}
                </Stack>
              ))}
              {pmvPhase?.status === "COMPLETED" && buildPhase?.status === "NOT_STARTED" ? (
                <Button variant="contained" disabled={busy} onClick={handleStartBuild} sx={{ alignSelf: "flex-start" }}>
                  Start BUILD
                </Button>
              ) : null}
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ display: currentView === "governance" ? "block" : "none" }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6">IDEA</Typography>
              <TextField label="Problem Statement" multiline minRows={2} value={problemStatement} onChange={(e) => setProblemStatement(e.target.value)} />
              <TextField label="Initial Idea" multiline minRows={2} value={initialIdea} onChange={(e) => setInitialIdea(e.target.value)} />
              <TextField label="Early Risks" multiline minRows={2} value={earlyRisks} onChange={(e) => setEarlyRisks(e.target.value)} />
              <TextField label="Idea Description" multiline minRows={3} value={ideaDescription} onChange={(e) => setIdeaDescription(e.target.value)} />
              <Button variant="contained" disabled={!canSaveIdea || busy} onClick={handleSaveIdea}>
                Save IDEA
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ display: currentView === "governance" ? "block" : "none" }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6">ANALYSIS</Typography>
              <TextField label="Requirements Summary" multiline minRows={2} value={requirementsSummary} onChange={(e) => setRequirementsSummary(e.target.value)} />
              <TextField label="Technical Analysis" multiline minRows={2} value={technicalAnalysis} onChange={(e) => setTechnicalAnalysis(e.target.value)} />
              <TextField label="Risk Assessment" multiline minRows={2} value={riskAssessment} onChange={(e) => setRiskAssessment(e.target.value)} />
              <TextField label="Cost & Time Estimates" multiline minRows={2} value={costTimeEstimates} onChange={(e) => setCostTimeEstimates(e.target.value)} />
              <TextField select label="Decision" value={analysisDecision} onChange={(e) => setAnalysisDecision(e.target.value as any)}>
                <MenuItem value="PROCEED_TO_MVP">PROCEED_TO_MVP</MenuItem>
                <MenuItem value="HOLD">HOLD</MenuItem>
                <MenuItem value="CANCEL">CANCEL</MenuItem>
              </TextField>
              <TextField label="Decision Summary" multiline minRows={2} value={decisionSummary} onChange={(e) => setDecisionSummary(e.target.value)} />
              <TextField select label="Confidence" value={confidenceLevel} onChange={(e) => setConfidenceLevel(e.target.value as any)}>
                <MenuItem value="LOW">LOW</MenuItem>
                <MenuItem value="MEDIUM">MEDIUM</MenuItem>
                <MenuItem value="HIGH">HIGH</MenuItem>
              </TextField>
              <Button variant="contained" disabled={!canSaveAnalysis || busy} onClick={handleSaveAnalysis}>
                Save ANALYSIS
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ display: currentView === "governance" ? "block" : "none" }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6">PMV Setup</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={3}>
                  <TextField label="Duration Value" type="number" value={durationValue} onChange={(e) => setDurationValue(e.target.value)} fullWidth />
                </Grid>
                <Grid item xs={12} md={3}>
                  <TextField select label="Duration Unit" value={durationUnit} onChange={(e) => setDurationUnit(e.target.value)} fullWidth>
                    <MenuItem value="days">days</MenuItem>
                    <MenuItem value="weeks">weeks</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} md={3}>
                  <TextField label="Estimated Budget" type="number" value={budgetAmount} onChange={(e) => setBudgetAmount(e.target.value)} fullWidth />
                </Grid>
                <Grid item xs={12} md={3}>
                  <TextField label="Currency" value={budgetCurrency} onChange={(e) => setBudgetCurrency(e.target.value)} fullWidth />
                </Grid>
              </Grid>
              <TextField label="Scope Definition" multiline minRows={2} value={scopeDefinition} onChange={(e) => setScopeDefinition(e.target.value)} />
              <TextField label="In Scope" multiline minRows={2} value={inScope} onChange={(e) => setInScope(e.target.value)} />
              <TextField label="Out of Scope" multiline minRows={2} value={outOfScope} onChange={(e) => setOutOfScope(e.target.value)} />
              <TextField label="Acceptance Criteria" multiline minRows={2} value={acceptanceCriteria} onChange={(e) => setAcceptanceCriteria(e.target.value)} />
              <TextField label="PMV Deliverables" multiline minRows={2} value={pmvDeliverables} onChange={(e) => setPmvDeliverables(e.target.value)} />
              <Button variant="contained" disabled={!canSavePmv || busy} onClick={handleSavePmvSetup}>
                Save PMV Setup
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6">AI Orchestration by Phase</Typography>
              <Typography color="text.secondary" variant="body2">
                The backend enforces tools by phase and requires explicit user approval before AI assistance.
              </Typography>
              <TextField select label="Phase" value={aiPhase} onChange={(e) => setAiPhase(e.target.value as AiPhase)}>
                <MenuItem value="IDEA">IDEA</MenuItem>
                <MenuItem value="ANALYSIS">ANALYSIS</MenuItem>
                <MenuItem value="PMV">PMV</MenuItem>
                <MenuItem value="BUILD">BUILD</MenuItem>
                <MenuItem value="SUPPORT">SUPPORT</MenuItem>
              </TextField>
              <Typography variant="body2">
                LLM profile: <strong>{aiCapabilities?.llm_profile ?? "..."}</strong>
              </Typography>
              <Stack direction={{ xs: "column", md: "row" }} spacing={1} flexWrap="wrap">
                {(aiCapabilities?.tools ?? []).map((tool) => {
                  const selected = aiSelectedTools.includes(tool.id);
                  return (
                    <Button
                      key={tool.id}
                      size="small"
                      variant={selected ? "contained" : "outlined"}
                      onClick={() => toggleAiTool(tool.id)}
                    >
                      {tool.label}
                    </Button>
                  );
                })}
              </Stack>
              <TextField
                label="Ask AI for this phase"
                multiline
                minRows={3}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={aiUserApproval}
                    onChange={(e) => setAiUserApproval(e.target.checked)}
                  />
                }
                label="I explicitly approve this AI assistance request"
              />
              <Button
                variant="contained"
                disabled={!canAskAi || busy || aiLoading}
                onClick={handleAiAssist}
              >
                Run AI Assist
              </Button>
              <Box>
                <Typography variant="subtitle2">AI Response</Typography>
                <Typography color="text.secondary" sx={{ whiteSpace: "pre-wrap" }}>
                  {aiResponse || "No response yet."}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2">Cumulative Context (Backend)</Typography>
                <Box
                  sx={{
                    mt: 1,
                    p: 1.5,
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 1,
                    maxHeight: 260,
                    overflow: "auto",
                    fontFamily: "monospace",
                    fontSize: 12,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {aiContext ? JSON.stringify(aiContext.cumulative_context, null, 2) : "Loading context..."}
                </Box>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        <Box sx={{ display: currentView === "ai" ? "block" : "none" }}>
          <SkillPanelByPhase
            projectId={projectId}
            phase={currentSkillPhase}
            title={`Skill Registry - ${currentSkillPhase}`}
          />
        </Box>

        <Box sx={{ display: currentView === "ai" ? "block" : "none" }}>
          <MemoryViewer projectId={projectId} phase={currentSkillPhase} />
        </Box>

        <Box sx={{ display: currentView === "ai" ? "block" : "none" }}>
          <AiProfilePanel />
        </Box>

        <Card variant="outlined" sx={{ display: currentView === "overview" ? "block" : "none" }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6">PMV Readiness (Backend)</Typography>
              <Typography>Score: {readiness?.score ?? 0}/100</Typography>
              <LinearProgress variant="determinate" value={readiness?.score ?? 0} />
              <Box>
                <Typography variant="subtitle2">Missing Items</Typography>
                {(readiness?.missing_items ?? []).map((item) => (
                  <Typography key={item} color="text.secondary">- {item}</Typography>
                ))}
              </Box>
              <Box>
                <Typography variant="subtitle2">Risks</Typography>
                {(readiness?.risks ?? []).map((item) => (
                  <Typography key={item} color="text.secondary">- {item}</Typography>
                ))}
              </Box>
              <Box>
                <Typography variant="subtitle2">Suggested Next Actions</Typography>
                {(readiness?.suggested_next_actions ?? []).map((item) => (
                  <Typography key={item} color="text.secondary">- {item}</Typography>
                ))}
              </Box>
              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <Button
                  variant="outlined"
                  disabled={!readiness?.can_request_scope_approval || busy}
                  onClick={handleRequestScopeApproval}
                >
                  Request Scope Approval
                </Button>
                <Button
                  variant="contained"
                  disabled={!readiness?.can_complete_pmv || busy}
                  onClick={handleCompletePmv}
                >
                  Complete PMV
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ display: currentView === "approvals" ? "block" : "none" }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6">Approvals</Typography>
              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <TextField select label="Approval Type" value={approvalType} onChange={(e) => setApprovalType(e.target.value)}>
                  <MenuItem value="GO_NO_GO">GO_NO_GO</MenuItem>
                  <MenuItem value="SCOPE_APPROVAL">SCOPE_APPROVAL</MenuItem>
                  <MenuItem value="BUDGET_APPROVAL">BUDGET_APPROVAL</MenuItem>
                  <MenuItem value="FINAL_DELIVERY_APPROVAL">FINAL_DELIVERY_APPROVAL</MenuItem>
                  <MenuItem value="CHANGE_REQUEST_APPROVAL">CHANGE_REQUEST_APPROVAL</MenuItem>
                </TextField>
                <Button
                  variant="contained"
                  onClick={handleCreateApproval}
                  disabled={
                    busy ||
                    !selectedApprovalPhaseId ||
                    hasApprovedSelectedApproval ||
                    hasActiveSelectedApproval
                  }
                >
                  Create Approval
                </Button>
              </Stack>
              {hasApprovedSelectedApproval ? (
                <Typography color="text.secondary" variant="body2">
                  This approval type is already approved for the current phase.
                </Typography>
              ) : null}
              {sortedApprovals.map((approval) => (
                <Card key={approval.approval_id} variant="outlined">
                  <CardContent>
                    <Stack spacing={1}>
                      <Typography>
                        {approval.approval_type} | {approval.status}
                      </Typography>
                      <Typography color="text.secondary">Phase: {approval.phase_id}</Typography>
                      <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
                        <Button
                          size="small"
                          disabled={approval.status !== "DRAFT" || busy}
                          onClick={() =>
                            withAction(
                              () =>
                                requestApproval(approval.approval_id, {
                                  request_summary: "Formal request from MVP governance flow.",
                                  snapshot_data: { project_state: project.state, project_phase: project.phase },
                                  requested_by: currentUserId || undefined,
                                }).then(() => Promise.resolve()),
                              "Approval requested",
                            )
                          }
                        >
                          Request
                        </Button>
                        <Button
                          size="small"
                          disabled={approval.status !== "REQUESTED" || busy}
                          onClick={() =>
                            withAction(
                              () =>
                                approveApproval(approval.approval_id, {
                                  decided_by: currentUserId,
                                  decision_comment: "Approved in MVP flow.",
                                }).then(() => Promise.resolve()),
                              "Approval approved",
                            )
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          disabled={approval.status !== "REQUESTED" || busy}
                          onClick={() =>
                            withAction(
                              () =>
                                rejectApproval(approval.approval_id, {
                                  decided_by: currentUserId,
                                  decision_comment: "Rejected in MVP flow.",
                                }).then(() => Promise.resolve()),
                              "Approval rejected",
                            )
                          }
                        >
                          Reject
                        </Button>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Container>
  );
}
