import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { getToken } from "../auth/auth.store";
import { getProject } from "../api/projects.api";
import { getIdea } from "../api/idea.api";
import { getAnalysis } from "../api/analysis.api";
import {
  createBuildReportDraft,
  getBuildDashboard,
  getBuildInsights,
  requestBuildClose,
  runBuildRiskAnalysis,
  sendBuildCopilot,
} from "../api/build.api";
import { createApproval, approveApproval, listApprovals, requestApproval } from "../api/approvals.api";
import {
  createMilestone,
  listMilestones,
  completeMilestone,
  blockMilestone,
  unblockMilestone,
} from "../api/milestones.api";
import { updatePhaseFields } from "../api/phases.api";
import { Approval } from "../types/approval";
import { Milestone } from "../types/milestone";
import { Project } from "../types/project";
import { SkillPanelByPhase } from "../components/SkillPanelByPhase";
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

function RadialWidget({ label, value }: { label: string; value: number }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <Card variant="outlined">
      <CardContent>
        <Stack alignItems="center" spacing={1}>
          <Box sx={{ position: "relative", display: "inline-flex" }}>
            <CircularProgress
              variant="determinate"
              value={100}
              size={92}
              thickness={4}
              sx={{ color: "rgba(148,163,184,0.25)", position: "absolute", left: 0 }}
            />
            <CircularProgress variant="determinate" value={percent} size={92} thickness={4} />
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
              <Typography variant="body1" fontWeight={700}>{percent}%</Typography>
            </Box>
          </Box>
          <Typography color="text.secondary" variant="body2">{label}</Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function BuildWorkspace() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = id ?? "";
  const currentView = searchParams.get("view") ?? "dashboard";
  const userId = getUserIdFromToken();

  const [project, setProject] = useState<Project | null>(null);
  const [ideaDescription, setIdeaDescription] = useState("");
  const [analysisData, setAnalysisData] = useState<{
    requirements_summary?: string;
    technical_analysis?: string;
    risk_assessment?: string;
    cost_time_estimates?: string;
    decision?: string | null;
    decision_summary?: string | null;
    confidence_level?: string | null;
  } | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [dashboard, setDashboard] = useState<any>(null);
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [approvedScope, setApprovedScope] = useState("");
  const [implementationNotes, setImplementationNotes] = useState("");
  const [changeLog, setChangeLog] = useState("");

  const [milestoneName, setMilestoneName] = useState("");
  const [milestoneTargetDate, setMilestoneTargetDate] = useState("");
  const [milestoneNotes, setMilestoneNotes] = useState("");

  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportContent, setReportContent] = useState("");
  const [reportTitle, setReportTitle] = useState("");

  const [copilotInput, setCopilotInput] = useState("");
  const [chat, setChat] = useState<Array<{ role: "user" | "assistant"; text: string }>>([]);

  const buildPhase = project?.phases?.find((phase) => phase.code === "BUILD");
  const finalDeliveryApproval = approvals.find(
    (approval) => approval.phase_id === buildPhase?.id && approval.approval_type === "FINAL_DELIVERY_APPROVAL",
  );

  const loadAll = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [projectData, milestoneData, approvalData, ideaData, analysis] = await Promise.all([
        getProject(projectId),
        listMilestones(projectId),
        listApprovals(projectId),
        getIdea(projectId).catch(() => null),
        getAnalysis(projectId).catch(() => null),
      ]);
      setProject(projectData);
      setMilestones(milestoneData);
      setApprovals(approvalData);
      setIdeaDescription(ideaData?.description ?? "");
      setAnalysisData(analysis);

      const build = projectData.phases?.find((phase) => phase.code === "BUILD");
      if (!build) {
        throw new Error("BUILD phase is missing for this project.");
      }
      setApprovedScope(build.approved_scope ?? "");
      setImplementationNotes(build.implementation_notes ?? "");
      setChangeLog(build.change_log ?? "");

      if (build.status === "ACTIVE" || build.status === "COMPLETED") {
        const [dashboardData, insightsData] = await Promise.all([
          getBuildDashboard(projectId),
          getBuildInsights(projectId),
        ]);
        setDashboard(dashboardData);
        setInsights(insightsData);
      } else {
        setDashboard(null);
        setInsights(null);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load BUILD workspace");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [projectId]);

  const withAction = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    setSuccess(null);
    try {
      await fn();
      await loadAll();
      setSuccess(ok);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setBusy(false);
    }
  };

  const runReport = async (kind: "executive" | "client" | "risk") => {
    setBusy(true);
    try {
      if (kind === "risk") {
        const risk = await runBuildRiskAnalysis(projectId);
        setReportTitle("Risk Report");
        setReportContent(
          [
            `Impact: ${risk.impact_level}`,
            `Probability: ${risk.probability_estimate}`,
            "",
            "Detected Risks:",
            ...risk.detected_risks.map((r) => `- ${r}`),
            "",
            "Mitigations:",
            ...risk.mitigation_suggestions.map((m) => `- ${m}`),
          ].join("\n"),
        );
      } else {
        const draft = await createBuildReportDraft(projectId);
        if (kind === "executive") {
          setReportTitle("Executive Report");
          setReportContent(
            [
              "Executive Summary:",
              draft.executive_summary,
              "",
              "Risk Summary:",
              draft.risk_summary,
              "",
              "Change Log Summary:",
              draft.change_log_summary,
            ].join("\n"),
          );
        } else {
          setReportTitle("Client Update");
          setReportContent(draft.stakeholder_update);
        }
      }
      setReportDialogOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Report generation failed");
    } finally {
      setBusy(false);
    }
  };

  const quickCopilot = async (message: string) => {
    setBusy(true);
    setChat((prev) => [...prev, { role: "user", text: message }]);
    try {
      const response = await sendBuildCopilot(projectId, message);
      setChat((prev) => [...prev, { role: "assistant", text: response.response }]);
    } catch (err) {
      setChat((prev) => [
        ...prev,
        { role: "assistant", text: err instanceof Error ? err.message : "Copilot failed" },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const buildMilestones = useMemo(
    () => milestones.filter((milestone) => milestone.phase_type === "BUILD"),
    [milestones],
  );
  const ideaPhase = project?.phases?.find((phase) => phase.code === "IDEA");
  const pmvPhase = project?.phases?.find((phase) => phase.code === "PMV");
  const switchView = (view: "dashboard" | "execution" | "delivery" | "intelligence") => {
    setSearchParams({ view });
  };

  if (loading) {
    return (
      <Container sx={{ py: 4 }}>
        <Typography>Loading BUILD workspace...</Typography>
      </Container>
    );
  }

  if (!project || !buildPhase) {
    return (
      <Container sx={{ py: 4 }}>
        <Alert severity="error">BUILD workspace unavailable for this project.</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth={false} sx={{ py: 3 }}>
      <Grid container spacing={2}>
        <Grid item xs={12} lg={currentView === "intelligence" ? 9 : 12}>
          <Stack spacing={2}>
            <Button variant="text" onClick={() => navigate(`/projects/${projectId}`)} sx={{ alignSelf: "flex-start" }}>
              Back to Project
            </Button>
            <Typography variant="h4">BUILD Workspace</Typography>
            <Typography color="text.secondary">
              {project.project_code} | {project.name} | BUILD {buildPhase.status}
            </Typography>

            {error && <Alert severity="error">{error}</Alert>}
            {success && <Alert severity="success">{success}</Alert>}
            {buildPhase.status === "COMPLETED" && (
              <Alert severity="success">
                BUILD successfully completed. Project ready for SUPPORT lifecycle.
              </Alert>
            )}

            <Grid container spacing={2}>
              <Grid item xs={12} md={3}>
                <RadialWidget label="Execution Progress" value={dashboard?.progress_percentage ?? 0} />
              </Grid>
              <Grid item xs={12} md={3}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography color="text.secondary" variant="body2">Milestones</Typography>
                    <Typography variant="h5">{dashboard?.completed_milestones ?? 0}/{dashboard?.total_milestones ?? 0}</Typography>
                    <Typography color="text.secondary" variant="body2">BUILD {buildPhase.status}</Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={3}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography color="text.secondary" variant="body2">Budget Remaining</Typography>
                    <Typography variant="h5">{dashboard?.budget_remaining ?? 0}</Typography>
                    <Typography color="text.secondary" variant="body2">Spent {dashboard?.budget_spent ?? 0}</Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={3}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography color="text.secondary" variant="body2">Risk Level</Typography>
                    <Typography variant="h5">{insights?.budget_risk_level ?? "LOW"}</Typography>
                    <Typography color="text.secondary" variant="body2">View {currentView}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Card variant="outlined">
              <CardContent>
                <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
                  <Button variant={currentView === "dashboard" ? "contained" : "outlined"} onClick={() => switchView("dashboard")}>Dashboard</Button>
                  <Button variant={currentView === "execution" ? "contained" : "outlined"} onClick={() => switchView("execution")}>Execution</Button>
                  <Button variant={currentView === "delivery" ? "contained" : "outlined"} onClick={() => switchView("delivery")}>Delivery</Button>
                  <Button variant={currentView === "intelligence" ? "contained" : "outlined"} onClick={() => switchView("intelligence")}>Intelligence</Button>
                </Stack>
              </CardContent>
            </Card>

            <Card variant="outlined" sx={{ display: currentView === "dashboard" ? "block" : "none" }}>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h6">Governance Context (IDEA - ANALYSIS - PMV)</Typography>
                  <TextField
                    label="IDEA Description"
                    value={ideaDescription}
                    multiline
                    minRows={2}
                    InputProps={{ readOnly: true }}
                  />
                  <TextField
                    label="IDEA Problem Statement"
                    value={ideaPhase?.problem_statement ?? ""}
                    multiline
                    minRows={2}
                    InputProps={{ readOnly: true }}
                  />
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Analysis Decision"
                        value={analysisData?.decision ?? ""}
                        fullWidth
                        InputProps={{ readOnly: true }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Confidence"
                        value={analysisData?.confidence_level ?? ""}
                        fullWidth
                        InputProps={{ readOnly: true }}
                      />
                    </Grid>
                  </Grid>
                  <TextField
                    label="Analysis Summary"
                    value={analysisData?.decision_summary ?? ""}
                    multiline
                    minRows={2}
                    InputProps={{ readOnly: true }}
                  />
                  <TextField
                    label="PMV Scope Definition"
                    value={pmvPhase?.scope_definition ?? ""}
                    multiline
                    minRows={2}
                    InputProps={{ readOnly: true }}
                  />
                  <TextField
                    label="PMV In Scope"
                    value={pmvPhase?.in_scope ?? ""}
                    multiline
                    minRows={2}
                    InputProps={{ readOnly: true }}
                  />
                  <TextField
                    label="PMV Out Of Scope"
                    value={pmvPhase?.out_of_scope ?? ""}
                    multiline
                    minRows={2}
                    InputProps={{ readOnly: true }}
                  />
                  <TextField
                    label="PMV Acceptance Criteria"
                    value={pmvPhase?.acceptance_criteria ?? ""}
                    multiline
                    minRows={2}
                    InputProps={{ readOnly: true }}
                  />
                </Stack>
              </CardContent>
            </Card>

            <Card variant="outlined" sx={{ display: currentView === "dashboard" ? "block" : "none" }}>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h6">Project Execution Overview</Typography>
                  <Typography>Progress: {dashboard?.progress_percentage ?? 0}%</Typography>
                  <LinearProgress value={dashboard?.progress_percentage ?? 0} variant="determinate" />
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={3}>
                      <Typography variant="caption">Milestones</Typography>
                      <Typography>{dashboard?.completed_milestones ?? 0}/{dashboard?.total_milestones ?? 0}</Typography>
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Typography variant="caption">Budget</Typography>
                      <Typography>{dashboard?.budget_spent ?? 0} spent / {dashboard?.budget_remaining ?? 0} remaining</Typography>
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Typography variant="caption">Active Risks</Typography>
                      <Typography>{dashboard?.active_risks ?? 0}</Typography>
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Typography variant="caption">Risk Level</Typography>
                      <Typography>{insights?.budget_risk_level ?? "LOW"}</Typography>
                    </Grid>
                  </Grid>
                </Stack>
              </CardContent>
            </Card>

            <Card variant="outlined" sx={{ display: currentView === "execution" ? "block" : "none" }}>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h6">Milestones</Typography>
                  <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
                    <TextField label="Milestone Name" value={milestoneName} onChange={(e) => setMilestoneName(e.target.value)} />
                    <TextField
                      label="Target Date"
                      type="date"
                      InputLabelProps={{ shrink: true }}
                      value={milestoneTargetDate}
                      onChange={(e) => setMilestoneTargetDate(e.target.value)}
                    />
                    <TextField label="Notes" value={milestoneNotes} onChange={(e) => setMilestoneNotes(e.target.value)} />
                    <Button
                      variant="contained"
                      disabled={busy || !milestoneName.trim() || buildPhase.status !== "ACTIVE"}
                      onClick={() =>
                        withAction(
                          () =>
                            createMilestone({
                              project_id: projectId,
                              phase_id: buildPhase.id,
                              phase_type: "BUILD",
                              name: milestoneName,
                              target_date: milestoneTargetDate ? `${milestoneTargetDate}T00:00:00.000Z` : undefined,
                              notes: milestoneNotes || undefined,
                            }).then(() => Promise.resolve()),
                          "BUILD milestone created",
                        )
                      }
                    >
                      Add Milestone
                    </Button>
                  </Stack>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Name</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Target</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {buildMilestones.map((milestone) => (
                        <TableRow key={milestone.milestone_id}>
                          <TableCell>{milestone.name}</TableCell>
                          <TableCell>{milestone.status}</TableCell>
                          <TableCell>{milestone.target_date ? new Date(milestone.target_date).toLocaleDateString() : "-"}</TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={1}>
                              <Button
                                size="small"
                                disabled={busy || milestone.status === "COMPLETED"}
                                onClick={() =>
                                  withAction(
                                    () => completeMilestone(milestone.milestone_id, "Completed in BUILD workspace").then(() => Promise.resolve()),
                                    "Milestone completed",
                                  )
                                }
                              >
                                Complete
                              </Button>
                              <Button
                                size="small"
                                disabled={busy || milestone.status !== "PENDING"}
                                onClick={() =>
                                  withAction(
                                    () => blockMilestone(milestone.milestone_id, "Blocked during execution").then(() => Promise.resolve()),
                                    "Milestone blocked",
                                  )
                                }
                              >
                                Block
                              </Button>
                              <Button
                                size="small"
                                disabled={busy || milestone.status !== "BLOCKED"}
                                onClick={() =>
                                  withAction(
                                    () => unblockMilestone(milestone.milestone_id).then(() => Promise.resolve()),
                                    "Milestone unblocked",
                                  )
                                }
                              >
                                Unblock
                              </Button>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Stack>
              </CardContent>
            </Card>

            <Card variant="outlined" sx={{ display: currentView === "execution" ? "block" : "none" }}>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h6">Implementation Log</Typography>
                  <TextField label="Approved Scope" multiline minRows={3} value={approvedScope} onChange={(e) => setApprovedScope(e.target.value)} />
                  <TextField label="Implementation Notes" multiline minRows={4} value={implementationNotes} onChange={(e) => setImplementationNotes(e.target.value)} />
                  <TextField label="Change Log" multiline minRows={4} value={changeLog} onChange={(e) => setChangeLog(e.target.value)} />
                  <Button
                    variant="contained"
                    disabled={busy || buildPhase.status !== "ACTIVE"}
                    onClick={() =>
                      withAction(
                        () =>
                          updatePhaseFields(buildPhase.id, {
                            approved_scope: approvedScope,
                            implementation_notes: implementationNotes,
                            change_log: changeLog,
                          }).then(() => Promise.resolve()),
                        "Implementation log updated",
                      )
                    }
                  >
                    Save Implementation Log
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            <Box sx={{ display: currentView === "intelligence" ? "block" : "none" }}>
              <SkillPanelByPhase projectId={projectId} phase="BUILD" title="Build Skills" />
            </Box>

            <Box sx={{ display: currentView === "intelligence" ? "block" : "none" }}>
              <MemoryViewer projectId={projectId} phase="BUILD" />
            </Box>

            <Box sx={{ display: currentView === "intelligence" ? "block" : "none" }}>
              <AiProfilePanel />
            </Box>

            <Card variant="outlined" sx={{ display: currentView === "delivery" ? "block" : "none" }}>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h6">Delivery Approval</Typography>
                  <Typography color="text.secondary">
                    FINAL_DELIVERY_APPROVAL: {finalDeliveryApproval?.status ?? "NOT_CREATED"}
                  </Typography>
                  <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
                    <Button
                      disabled={busy || !!finalDeliveryApproval || buildPhase.status !== "ACTIVE"}
                      onClick={() =>
                        withAction(
                          () =>
                            createApproval({
                              project_id: projectId,
                              phase_id: buildPhase.id,
                              approval_type: "FINAL_DELIVERY_APPROVAL",
                              requested_by: userId || undefined,
                            }).then(() => Promise.resolve()),
                          "Final delivery approval created",
                        )
                      }
                    >
                      Create Final Delivery Approval
                    </Button>
                    <Button
                      disabled={busy || finalDeliveryApproval?.status !== "DRAFT"}
                      onClick={() =>
                        withAction(
                          () =>
                            requestApproval(finalDeliveryApproval!.approval_id, {
                              request_summary: "Build delivery package submitted for approval.",
                              requested_by: userId || undefined,
                              snapshot_data: {
                                progress_percentage: dashboard?.progress_percentage ?? 0,
                                completion_notes: implementationNotes,
                              },
                            }).then(() => Promise.resolve()),
                          "Final delivery approval requested",
                        )
                      }
                    >
                      Request Approval
                    </Button>
                    <Button
                      disabled={busy || finalDeliveryApproval?.status !== "REQUESTED"}
                      onClick={() =>
                        withAction(
                          () =>
                            approveApproval(finalDeliveryApproval!.approval_id, {
                              decided_by: userId,
                              decision_comment: "Approved from BUILD workspace",
                            }).then(() => Promise.resolve()),
                          "Final delivery approved",
                        )
                      }
                    >
                      Approve
                    </Button>
                    <Button
                      variant="contained"
                      color="success"
                      disabled={busy || buildPhase.status !== "ACTIVE"}
                      onClick={() => withAction(() => requestBuildClose(projectId).then(() => Promise.resolve()), "BUILD closed successfully")}
                    >
                      Complete BUILD
                    </Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>

            <Card variant="outlined" sx={{ display: currentView === "delivery" ? "block" : "none" }}>
              <CardContent>
                <Stack spacing={2}>
                  <Typography variant="h6">Reports</Typography>
                  <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
                    <Button disabled={busy} onClick={() => runReport("executive")}>
                      Generate Executive Report
                    </Button>
                    <Button disabled={busy} onClick={() => runReport("client")}>
                      Generate Client Update
                    </Button>
                    <Button disabled={busy} onClick={() => runReport("risk")}>
                      Generate Risk Report
                    </Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Grid>

        <Grid item xs={12} lg={3} sx={{ display: currentView === "intelligence" ? "block" : "none" }}>
          <Card variant="outlined" sx={{ position: { lg: "sticky" }, top: { lg: 20 } }}>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6">AI Copilot</Typography>
                <Stack spacing={1}>
                  <Button size="small" onClick={() => quickCopilot("Summarize current execution status")} disabled={busy}>
                    Summarize status
                  </Button>
                  <Button size="small" onClick={() => quickCopilot("Draft stakeholder email")} disabled={busy}>
                    Draft stakeholder email
                  </Button>
                  <Button size="small" onClick={() => quickCopilot("Generate weekly update")} disabled={busy}>
                    Generate weekly update
                  </Button>
                  <Button size="small" onClick={() => quickCopilot("List execution risks")} disabled={busy}>
                    List execution risks
                  </Button>
                </Stack>
                <TextField
                  label="Ask Copilot"
                  multiline
                  minRows={3}
                  value={copilotInput}
                  onChange={(e) => setCopilotInput(e.target.value)}
                />
                <Button
                  variant="contained"
                  disabled={busy || !copilotInput.trim()}
                  onClick={() => {
                    const msg = copilotInput.trim();
                    setCopilotInput("");
                    quickCopilot(msg);
                  }}
                >
                  Send
                </Button>
                <Box sx={{ maxHeight: 420, overflow: "auto", border: "1px solid rgba(148,163,184,0.2)", borderRadius: 2, p: 1 }}>
                  {chat.length === 0 ? (
                    <Typography color="text.secondary" variant="body2">
                      Context-aware AI responses will appear here.
                    </Typography>
                  ) : (
                    <Stack spacing={1}>
                      {chat.map((entry, idx) => (
                        <Box key={`${entry.role}-${idx}`} sx={{ p: 1, borderRadius: 1, background: entry.role === "assistant" ? "rgba(78,163,255,0.12)" : "rgba(148,163,184,0.12)" }}>
                          <Typography variant="caption">{entry.role.toUpperCase()}</Typography>
                          <Typography variant="body2">{entry.text}</Typography>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={reportDialogOpen} onClose={() => setReportDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{reportTitle}</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <TextField multiline minRows={16} value={reportContent} InputProps={{ readOnly: true }} />
            <Button onClick={() => navigator.clipboard?.writeText(reportContent)}>Copy</Button>
          </Stack>
        </DialogContent>
      </Dialog>
    </Container>
  );
}
