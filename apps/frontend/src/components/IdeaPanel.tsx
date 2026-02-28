import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Stack, TextField, Typography } from "@mui/material";
import axios from "axios";
import { createIdea, getIdea, Idea, updateIdea } from "../api/idea.api";
import { getErrorMessage } from "../api/axios";
import { updateIdeaPhase } from "../api/phases.api";
import { Panel } from "./Panel";
import { TimeEntriesHistoryPanel } from "./TimeEntriesHistoryPanel";

interface IdeaPanelProps {
  projectId: string;
  projectPhase: string;
  ideaPhaseId?: string;
  mode?: "live" | "sandbox";
  ideaFields?: {
    problem_statement?: string | null;
    initial_idea?: string | null;
    early_risks?: string | null;
  };
  onSaved?: () => void;
}

export function IdeaPanel({ projectId, projectPhase, ideaPhaseId, mode = "live", ideaFields, onSaved }: IdeaPanelProps) {
  const [idea, setIdea] = useState<Idea | null>(null);
  const [description, setDescription] = useState("");
  const [problemStatement, setProblemStatement] = useState("");
  const [initialIdea, setInitialIdea] = useState("");
  const [earlyRisks, setEarlyRisks] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [sandboxSaved, setSandboxSaved] = useState(false);

  const isSandbox = mode === "sandbox";
  const isEditable = isSandbox || projectPhase === "IDEA";

  useEffect(() => {
    if (isSandbox) {
      const stored = localStorage.getItem(`dus:sandbox:idea:${projectId}`);
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as {
            description?: string;
            problem_statement?: string;
            initial_idea?: string;
            early_risks?: string;
          };
          setDescription(parsed.description ?? "");
          setProblemStatement(parsed.problem_statement ?? "");
          setInitialIdea(parsed.initial_idea ?? "");
          setEarlyRisks(parsed.early_risks ?? "");
        } catch {
          setError("Unable to load sandbox data.");
        }
      }
      setLoading(false);
      return;
    }
    let isMounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const data = await getIdea(projectId);
        if (!isMounted) {
          return;
        }
        setIdea(data);
        setDescription(data.description ?? "");
        setError(null);
      } catch (err) {
        if (!isMounted) {
          return;
        }
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setIdea(null);
          setDescription("");
          setError(null);
        } else {
          setError(getErrorMessage(err));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [isSandbox, projectId]);

  useEffect(() => {
    if (!isEditable) {
      setExpanded(false);
    }
  }, [isEditable]);

  useEffect(() => {
    if (!ideaFields) {
      return;
    }
    const hasAny =
      ideaFields.problem_statement !== undefined ||
      ideaFields.initial_idea !== undefined ||
      ideaFields.early_risks !== undefined;
    if (!hasAny) {
      return;
    }
    setProblemStatement(ideaFields.problem_statement ?? "");
    setInitialIdea(ideaFields.initial_idea ?? "");
    setEarlyRisks(ideaFields.early_risks ?? "");
  }, [ideaFields]);

  const saveDisabled = useMemo(() => {
    if (!isEditable || saving) {
      return true;
    }
    if (isSandbox) {
      return !(description.trim() || initialIdea.trim() || earlyRisks.trim());
    }
    return false;
  }, [description, earlyRisks, initialIdea, isEditable, isSandbox, saving]);

  const handleSave = async () => {
    if (!isEditable) {
      return;
    }
    if (isSandbox) {
      setSaving(true);
      try {
        const payload = {
          description: description.trim(),
          problem_statement: problemStatement.trim(),
          initial_idea: initialIdea.trim(),
          early_risks: earlyRisks.trim(),
        };
        localStorage.setItem(`dus:sandbox:idea:${projectId}`, JSON.stringify(payload));
        setSandboxSaved(true);
        setError(null);
      } catch {
        setError("Unable to save sandbox data.");
      } finally {
        setSaving(false);
      }
      return;
    }
    setSaving(true);
    try {
      const payload = {
        description: description.trim(),
      };
      const data = idea
        ? await updateIdea(projectId, payload)
        : await createIdea(projectId, payload);
      if (ideaPhaseId) {
        await updateIdeaPhase(ideaPhaseId, {
          problem_statement: problemStatement.trim(),
          initial_idea: initialIdea.trim(),
          early_risks: earlyRisks.trim(),
        });
      }
      setIdea(data);
      setDescription(data.description ?? description.trim());
      setProblemStatement(problemStatement.trim());
      setInitialIdea(initialIdea.trim());
      setEarlyRisks(earlyRisks.trim());
      setError(null);
      onSaved?.();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel>
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="space-between" alignItems={{ sm: "center" }}>
          <Stack spacing={0.5}>
            <Typography variant="subtitle1">{isSandbox ? "Sandbox" : "Idea"}</Typography>
            <Typography color="text.secondary">
              {isSandbox
                ? "Quick notes before the project starts. Keep it lightweight."
                : "Capture the problem statement and references that anchor this project."}
            </Typography>
          </Stack>
          {!isEditable ? (
            <Button variant="outlined" onClick={() => setExpanded((prev) => !prev)}>
              {expanded ? "Hide Idea" : "View Idea"}
            </Button>
          ) : null}
        </Stack>

        {error && <Alert severity="error">{error}</Alert>}

        {isSandbox && sandboxSaved && <Alert severity="success">Sandbox saved locally.</Alert>}

        {isSandbox && (
          <Alert severity="warning">
            Sandbox mode: changes are stored locally and will not sync until the project is ACTIVE.
          </Alert>
        )}

        {!isSandbox && !isEditable && (
          <Alert severity="info">
            Idea locked ƒ?" project has moved to the next phase.
          </Alert>
        )}

        {expanded ? (
          <>
            {isSandbox ? (
              <>
                <TextField
                  label="Sandbox Summary"
                  multiline
                  minRows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  disabled={!isEditable || loading}
                />
                <TextField
                  label="Potential Direction"
                  multiline
                  minRows={3}
                  value={initialIdea}
                  onChange={(event) => setInitialIdea(event.target.value)}
                  disabled={!isEditable || loading}
                />
                <TextField
                  label="Risks / Unknowns"
                  multiline
                  minRows={3}
                  value={earlyRisks}
                  onChange={(event) => setEarlyRisks(event.target.value)}
                  disabled={!isEditable || loading}
                />
              </>
            ) : (
              <>
                <TextField
                  label="Problem Statement"
                  multiline
                  minRows={3}
                  value={problemStatement}
                  onChange={(event) => setProblemStatement(event.target.value)}
                  disabled={!isEditable || loading}
                  required
                />
                <TextField
                  label="Initial Idea"
                  multiline
                  minRows={3}
                  value={initialIdea}
                  onChange={(event) => setInitialIdea(event.target.value)}
                  disabled={!isEditable || loading}
                  required
                />
                <TextField
                  label="Early Risks"
                  multiline
                  minRows={3}
                  value={earlyRisks}
                  onChange={(event) => setEarlyRisks(event.target.value)}
                  disabled={!isEditable || loading}
                  required
                />
                <TextField
                  label="Idea Description"
                  multiline
                  minRows={4}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  disabled={!isEditable || loading}
                  required
                />
              </>
            )}

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="flex-end">
              <Button variant="contained" onClick={handleSave} disabled={saveDisabled}>
                {isSandbox ? "Save Sandbox" : idea ? "Update Idea" : "Save Idea"}
              </Button>
            </Stack>

            {!isSandbox && <TimeEntriesHistoryPanel projectId={projectId} phase="IDEA" title="Idea Time Entries" />}
          </>
        ) : (
          <Typography color="text.secondary">Idea details are hidden.</Typography>
        )}
      </Stack>
    </Panel>
  );
}
