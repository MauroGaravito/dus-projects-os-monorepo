import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { activateAiProfile, createAiProfile, listAiProfiles, updateAiProfile, UpsertAiProfilePayload } from "../api/ai-profile.api";
import { getErrorMessage } from "../api/axios";

const DEFAULT_PROFILE: UpsertAiProfilePayload = {
  name: "Profile",
  description: "AI behavior profile",
  tone: "Professional",
  decision_style: "BALANCED",
  risk_tolerance: 40,
  verbosity: "STANDARD",
  allowed_tools: ["openai"],
  system_prompt_template: "You are a governance assistant.",
};

export function AiProfilePanel() {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<UpsertAiProfilePayload>(DEFAULT_PROFILE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = useMemo(() => profiles.find((row) => row.id === selectedId), [profiles, selectedId]);

  const load = async () => {
    try {
      const rows = await listAiProfiles();
      setProfiles(rows);
      const first = rows[0];
      if (first) {
        setSelectedId(first.id);
      }
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selected) return;
    setDraft({
      name: selected.name,
      description: selected.description,
      tone: selected.tone,
      decision_style: selected.decision_style,
      risk_tolerance: selected.risk_tolerance,
      verbosity: selected.verbosity,
      allowed_tools: selected.allowed_tools,
      system_prompt_template: selected.system_prompt_template,
      active: selected.active,
    });
  }, [selectedId]);

  const handleSave = async () => {
    setBusy(true);
    try {
      if (selected) {
        await updateAiProfile(selected.id, draft);
      } else {
        await createAiProfile(draft);
      }
      await load();
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleActivate = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await activateAiProfile(selected.id);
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
          <Typography variant="h6">AI Personality Engine</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField select label="Profile" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            {profiles.map((profile) => (
              <MenuItem key={profile.id} value={profile.id}>
                {profile.name} {profile.active ? "(ACTIVE)" : ""}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Name" value={draft.name} onChange={(e) => setDraft((x) => ({ ...x, name: e.target.value }))} />
          <TextField label="Description" value={draft.description} onChange={(e) => setDraft((x) => ({ ...x, description: e.target.value }))} />
          <TextField label="Tone" value={draft.tone} onChange={(e) => setDraft((x) => ({ ...x, tone: e.target.value }))} />
          <TextField select label="Decision Style" value={draft.decision_style} onChange={(e) => setDraft((x) => ({ ...x, decision_style: e.target.value as any }))}>
            <MenuItem value="CONSERVATIVE">CONSERVATIVE</MenuItem>
            <MenuItem value="BALANCED">BALANCED</MenuItem>
            <MenuItem value="AGGRESSIVE">AGGRESSIVE</MenuItem>
          </TextField>
          <TextField
            label="Risk Tolerance (0-100)"
            type="number"
            value={draft.risk_tolerance}
            onChange={(e) => setDraft((x) => ({ ...x, risk_tolerance: Number(e.target.value) }))}
          />
          <TextField select label="Verbosity" value={draft.verbosity} onChange={(e) => setDraft((x) => ({ ...x, verbosity: e.target.value as any }))}>
            <MenuItem value="SHORT">SHORT</MenuItem>
            <MenuItem value="STANDARD">STANDARD</MenuItem>
            <MenuItem value="DETAILED">DETAILED</MenuItem>
          </TextField>
          <TextField
            label="Allowed Tools (comma separated)"
            value={draft.allowed_tools.join(",")}
            onChange={(e) =>
              setDraft((x) => ({
                ...x,
                allowed_tools: e.target.value
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean),
              }))
            }
          />
          <TextField
            label="System Prompt Template"
            value={draft.system_prompt_template}
            onChange={(e) => setDraft((x) => ({ ...x, system_prompt_template: e.target.value }))}
            multiline
            minRows={4}
          />
          <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
            <Button variant="contained" onClick={handleSave} disabled={busy}>
              Save Profile
            </Button>
            <Button variant="outlined" onClick={handleActivate} disabled={busy || !selected}>
              Activate Profile
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
