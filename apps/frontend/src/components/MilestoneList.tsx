import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Divider,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Chip,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Milestone } from "../types/milestone";

interface MilestoneListProps {
  milestones: Milestone[];
  defaultProjectId?: string;
  defaultPhaseId?: string;
  defaultPhaseType?: string;
  activePhaseId?: string;
  activePhaseType?: string;
  onCreate: (values: {
    project_id: string;
    phase_id: string;
    phase_type: string;
    name: string;
    description?: string;
    target_date?: string;
    notes?: string;
  }) => void;
  onUpdate: (milestoneId: string, values: { name?: string; description?: string; target_date?: string; notes?: string; phase_id?: string }) => void;
  onComplete: (milestoneId: string, notes?: string) => void;
  onBlock: (milestoneId: string, reason: string) => void;
  onUnblock: (milestoneId: string) => void;
  busy?: boolean;
}

export function MilestoneList({
  milestones,
  defaultProjectId,
  defaultPhaseId,
  defaultPhaseType,
  activePhaseId,
  activePhaseType,
  onCreate,
  onUpdate = () => {},
  onComplete,
  onBlock,
  onUnblock,
  busy,
}: MilestoneListProps) {
  const toIsoDateTime = (value: string) => {
    if (!value.trim()) {
      return undefined;
    }
    return `${value}T00:00:00.000Z`;
  };
  const [projectId, setProjectId] = useState("");
  const [phaseId, setPhaseId] = useState("");
  const [phaseType, setPhaseType] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [notes, setNotes] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [blockReasons, setBlockReasons] = useState<Record<string, string>>({});
  const [completionNotes, setCompletionNotes] = useState<Record<string, string>>({});
  const [editingIds, setEditingIds] = useState<Record<string, boolean>>({});
  const [editDrafts, setEditDrafts] = useState<Record<string, { name: string; description: string; target_date: string; notes: string }>>({});

  useEffect(() => {
    if (!projectId && defaultProjectId) {
      setProjectId(defaultProjectId);
    }
  }, [defaultProjectId, projectId]);

  useEffect(() => {
    if (defaultPhaseId) {
      setPhaseId(defaultPhaseId);
    }
  }, [defaultPhaseId]);

  useEffect(() => {
    if (defaultPhaseType) {
      setPhaseType(defaultPhaseType);
    }
  }, [defaultPhaseType]);

  const handleCreate = () => {
    if (!projectId.trim() || !phaseId.trim() || !phaseType.trim() || !name.trim()) {
      return;
    }
    onCreate({
      project_id: projectId.trim(),
      phase_id: phaseId.trim(),
      phase_type: phaseType.trim(),
      name: name.trim(),
      description: description.trim() || undefined,
      target_date: toIsoDateTime(targetDate) ?? undefined,
      notes: notes.trim() || undefined,
    });
    setCreateOpen(false);
  };

  return (
    <Stack spacing={2}>
      <Alert severity="info">
        Showing milestones for this project. Only the active phase can be updated.
      </Alert>

      <Card variant="outlined">
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }} justifyContent="space-between">
            <Typography variant="subtitle1">Milestones</Typography>
            <Button
              variant="contained"
              onClick={() => setCreateOpen(true)}
              disabled={busy || !phaseId || !phaseType}
            >
              New Milestone
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Divider />

      {milestones.length ? (
        <Stack spacing={2}>
          {milestones.map((milestone) => {
            const status = milestone.status;
            const matchesActive =
              (activePhaseId && milestone.phase_id === activePhaseId) ||
              (activePhaseType && milestone.phase_type === activePhaseType);
            const canComplete = true;
            const canBlock = true;
            const canUnblock = true;
            const canEdit = true;
            const noteValue = completionNotes[milestone.milestone_id] ?? "";
            const blockValue = blockReasons[milestone.milestone_id] ?? "";
            const isEditing = editingIds[milestone.milestone_id] ?? false;
            const draft = editDrafts[milestone.milestone_id] ?? {
              name: milestone.name ?? "",
              description: milestone.description ?? "",
              target_date: milestone.target_date ?? "",
              notes: milestone.notes ?? "",
            };

            return (
            <Card key={milestone.milestone_id} variant="outlined">
              <CardContent>
                <Stack spacing={1.5}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="space-between">
                    <Stack spacing={0.5}>
                      <Typography variant="subtitle2">{milestone.name}</Typography>
                      <Typography color="text.secondary" variant="caption">
                        {milestone.milestone_id}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Chip label={milestone.phase_type} variant="outlined" />
                      <Chip label={milestone.status} color={milestone.status === "COMPLETED" ? "success" : "default"} />
                      {!matchesActive && <Chip label="Read-only" variant="outlined" />}
                    </Stack>
                  </Stack>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <Typography color="text.secondary" variant="caption">
                      Target: {milestone.target_date ?? "-"}
                    </Typography>
                    <Typography color="text.secondary" variant="caption">
                      Completed: {milestone.completed_at ?? "-"}
                    </Typography>
                    <Typography color="text.secondary" variant="caption">
                      Blocked: {milestone.blocked_reason ?? "-"}
                    </Typography>
                  </Stack>
                  {canEdit && (
                    <Stack spacing={1}>
                      {isEditing ? (
                        <>
                          <TextField
                            label="Name"
                            value={draft.name}
                            onChange={(event) =>
                              setEditDrafts((prev) => ({
                                ...prev,
                                [milestone.milestone_id]: {
                                  ...draft,
                                  name: event.target.value,
                                },
                              }))
                            }
                          />
                          <TextField
                            label="Description"
                            value={draft.description}
                            onChange={(event) =>
                              setEditDrafts((prev) => ({
                                ...prev,
                                [milestone.milestone_id]: {
                                  ...draft,
                                  description: event.target.value,
                                },
                              }))
                            }
                          />
                          <TextField
                            label="Target Date"
                            type="date"
                            value={draft.target_date}
                            onChange={(event) =>
                              setEditDrafts((prev) => ({
                                ...prev,
                                [milestone.milestone_id]: {
                                  ...draft,
                                  target_date: event.target.value,
                                },
                              }))
                            }
                            InputLabelProps={{ shrink: true }}
                          />
                          <TextField
                            label="Notes"
                            value={draft.notes}
                            onChange={(event) =>
                              setEditDrafts((prev) => ({
                                ...prev,
                                [milestone.milestone_id]: {
                                  ...draft,
                                  notes: event.target.value,
                                },
                              }))
                            }
                          />
                          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                            <Button
                              variant="contained"
                              onClick={() => {
                                onUpdate(milestone.milestone_id, {
                                  name: draft.name.trim() || undefined,
                                  description: draft.description.trim() || undefined,
                                  target_date: toIsoDateTime(draft.target_date) ?? undefined,
                                  notes: draft.notes.trim() || undefined,
                                });
                                setEditingIds((prev) => ({ ...prev, [milestone.milestone_id]: false }));
                              }}
                              disabled={busy || !draft.name.trim()}
                            >
                              Save
                            </Button>
                            <Button
                              variant="outlined"
                              onClick={() =>
                                setEditingIds((prev) => ({ ...prev, [milestone.milestone_id]: false }))
                              }
                              disabled={busy}
                            >
                              Cancel
                            </Button>
                          </Stack>
                        </>
                      ) : (
                        <Button
                          variant="outlined"
                          onClick={() =>
                            setEditingIds((prev) => ({ ...prev, [milestone.milestone_id]: true }))
                          }
                          disabled={busy}
                        >
                          Edit
                        </Button>
                      )}
                    </Stack>
                  )}
                  {(canComplete || canBlock || canUnblock) && (
                    <Stack spacing={1}>
                      {canComplete && (
                        <TextField
                          label="Completion Notes"
                          value={noteValue}
                          onChange={(event) =>
                            setCompletionNotes((prev) => ({
                              ...prev,
                              [milestone.milestone_id]: event.target.value,
                            }))
                          }
                        />
                      )}
                      {canBlock && (
                        <TextField
                          label="Block Reason"
                          value={blockValue}
                          onChange={(event) =>
                            setBlockReasons((prev) => ({
                              ...prev,
                              [milestone.milestone_id]: event.target.value,
                            }))
                          }
                        />
                      )}
                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                        {canComplete && (
                          <Button
                            variant="contained"
                            onClick={() => onComplete(milestone.milestone_id, noteValue || undefined)}
                            disabled={busy}
                          >
                            Complete
                          </Button>
                        )}
                        {canBlock && (
                          <Button
                            variant="outlined"
                            color="error"
                            onClick={() => onBlock(milestone.milestone_id, blockValue)}
                            disabled={!blockValue.trim() || busy}
                          >
                            Block
                          </Button>
                        )}
                        {canUnblock && (
                          <Button
                            variant="outlined"
                            onClick={() => onUnblock(milestone.milestone_id)}
                            disabled={busy}
                          >
                            Unblock
                          </Button>
                        )}
                      </Stack>
                    </Stack>
                  )}
                </Stack>
              </CardContent>
            </Card>
          );
          })}
        </Stack>
      ) : (
        <Typography color="text.secondary">No milestones loaded in this session.</Typography>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Milestone</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Project ID" value={projectId} disabled />
            <TextField label="Phase ID" value={phaseId} disabled />
            <TextField label="Phase Type" value={phaseType} disabled />
            <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} />
            <TextField
              label="Description (optional)"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <TextField
              label="Target Date (optional)"
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField label="Notes (optional)" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={!projectId.trim() || !phaseId.trim() || !phaseType.trim() || !name.trim() || busy}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

    </Stack>
  );
}
