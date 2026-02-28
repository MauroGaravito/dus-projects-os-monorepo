import { useEffect, useState } from "react";
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { getErrorMessage } from "../api/axios";
import { createMemory, deleteMemory, listMemory, MemoryType, ProjectMemory } from "../api/memory.api";
import { SkillPhase } from "../api/skills.api";

type MemoryViewerProps = {
  projectId: string;
  phase: SkillPhase;
};

export function MemoryViewer({ projectId, phase }: MemoryViewerProps) {
  const [rows, setRows] = useState<ProjectMemory[]>([]);
  const [memoryType, setMemoryType] = useState<MemoryType>("CONVERSATIONAL");
  const [summary, setSummary] = useState("");
  const [contentText, setContentText] = useState("{}");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const data = await listMemory(projectId, phase);
      setRows(data);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    load();
  }, [projectId, phase]);

  const handleCreate = async () => {
    setBusy(true);
    try {
      const parsed = JSON.parse(contentText || "{}");
      await createMemory({
        project_id: projectId,
        phase,
        memory_type: memoryType,
        content: parsed,
        summary: summary || undefined,
      });
      setSummary("");
      setContentText("{}");
      await load();
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    try {
      await deleteMemory(id);
      await load();
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h6">Memory Viewer</Typography>
          {error && <Alert severity="error">{error}</Alert>}

          <TextField select label="Memory Type" value={memoryType} onChange={(e) => setMemoryType(e.target.value as MemoryType)}>
            <MenuItem value="STRATEGIC">STRATEGIC</MenuItem>
            <MenuItem value="OPERATIONAL">OPERATIONAL</MenuItem>
            <MenuItem value="CONVERSATIONAL">CONVERSATIONAL</MenuItem>
          </TextField>
          <TextField label="Summary" value={summary} onChange={(e) => setSummary(e.target.value)} />
          <TextField
            label="Content JSON"
            value={contentText}
            onChange={(e) => setContentText(e.target.value)}
            multiline
            minRows={3}
          />
          <Button variant="contained" disabled={busy} onClick={handleCreate}>
            Add Memory
          </Button>

          <Stack spacing={1}>
            {rows.map((row) => (
              <Card key={row.id} variant="outlined">
                <CardContent sx={{ py: "10px !important" }}>
                  <Stack spacing={1}>
                    <Typography variant="body2">
                      {row.memory_type} | {row.phase}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {row.summary}
                    </Typography>
                    <Button size="small" color="error" onClick={() => handleDelete(row.id)} disabled={busy}>
                      Delete
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            ))}
            {rows.length === 0 && (
              <Typography color="text.secondary" variant="body2">
                No memory entries for this phase.
              </Typography>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
