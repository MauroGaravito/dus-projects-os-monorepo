import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { getErrorMessage } from "../api/axios";
import {
  executeSkill,
  listSkillAudit,
  listSkills,
  Skill,
  SkillAuditLog,
  SkillPhase,
} from "../api/skills.api";

type SkillPanelByPhaseProps = {
  projectId: string;
  phase: SkillPhase;
  title?: string;
};

function initialInputsFromSchema(skill?: Skill | null): Record<string, unknown> {
  if (!skill) return {};
  const schemaProperties = (skill.input_schema?.properties as Record<string, unknown> | undefined) ?? {};
  return Object.keys(schemaProperties).reduce<Record<string, unknown>>((acc, key) => {
    acc[key] = "";
    return acc;
  }, {});
}

export function SkillPanelByPhase({ projectId, phase, title }: SkillPanelByPhaseProps) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [selectedSkillId, setSelectedSkillId] = useState("");
  const [inputs, setInputs] = useState<Record<string, unknown>>({});
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [userApproved, setUserApproved] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [logs, setLogs] = useState<SkillAuditLog[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSkill = useMemo(
    () => skills.find((skill) => skill.id === selectedSkillId) ?? null,
    [skills, selectedSkillId],
  );

  const loadData = async () => {
    if (!projectId) return;
    try {
      const [skillData, logData] = await Promise.all([listSkills(phase), listSkillAudit(projectId, phase)]);
      setSkills(skillData);
      setLogs(logData);
      const defaultSkill = skillData[0];
      setSelectedSkillId(defaultSkill?.id ?? "");
      setInputs(initialInputsFromSchema(defaultSkill));
      setSelectedTools([]);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId, phase]);

  useEffect(() => {
    setInputs(initialInputsFromSchema(selectedSkill));
    setSelectedTools([]);
    setResult(null);
  }, [selectedSkillId]);

  const toggleTool = (tool: string) => {
    setSelectedTools((current) =>
      current.includes(tool) ? current.filter((item) => item !== tool) : [...current, tool],
    );
  };

  const runSkill = async () => {
    if (!selectedSkill || !projectId) return;
    setBusy(true);
    try {
      const response = await executeSkill(selectedSkill.id, {
        project_id: projectId,
        phase,
        inputs,
        tools: selectedTools,
        user_approved: userApproved,
      });
      setResult(response.output);
      await loadData();
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const inputProps = (selectedSkill?.input_schema?.properties as Record<string, any> | undefined) ?? {};

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h6">{title ?? `Skills - ${phase}`}</Typography>
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            select
            label="Skill"
            value={selectedSkillId}
            onChange={(event) => setSelectedSkillId(event.target.value)}
          >
            {skills.map((skill) => (
              <MenuItem key={skill.id} value={skill.id}>
                {skill.name}
              </MenuItem>
            ))}
          </TextField>

          <Typography color="text.secondary">{selectedSkill?.description ?? "No skill selected."}</Typography>

          <Typography variant="subtitle2">Allowed tools</Typography>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1} flexWrap="wrap">
            {(selectedSkill?.allowed_tools ?? []).map((tool) => {
              const selected = selectedTools.includes(tool);
              return (
                <Button
                  key={tool}
                  size="small"
                  variant={selected ? "contained" : "outlined"}
                  onClick={() => toggleTool(tool)}
                >
                  {tool}
                </Button>
              );
            })}
          </Stack>

          {Object.keys(inputProps).map((key) => (
            <TextField
              key={key}
              label={key}
              value={String(inputs[key] ?? "")}
              onChange={(event) =>
                setInputs((current) => ({
                  ...current,
                  [key]: event.target.value,
                }))
              }
            />
          ))}

          <FormControlLabel
            control={
              <Checkbox checked={userApproved} onChange={(event) => setUserApproved(event.target.checked)} />
            }
            label="Aprobación explícita del usuario"
          />

          <Button
            variant="contained"
            disabled={busy || !selectedSkill || !userApproved}
            onClick={runSkill}
          >
            Ejecutar skill
          </Button>

          <Box>
            <Typography variant="subtitle2">Resultado</Typography>
            <Box
              sx={{
                mt: 1,
                p: 1.5,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
                fontFamily: "monospace",
                fontSize: 12,
                whiteSpace: "pre-wrap",
                maxHeight: 220,
                overflow: "auto",
              }}
            >
              {result ? JSON.stringify(result, null, 2) : "No output yet."}
            </Box>
          </Box>

          <Box>
            <Typography variant="subtitle2">Activity Log</Typography>
            <Stack spacing={1} sx={{ mt: 1 }}>
              {logs.slice(0, 5).map((log) => (
                <Card key={log.id} variant="outlined">
                  <CardContent sx={{ py: "10px !important" }}>
                    <Typography variant="body2">
                      {log.skill?.name ?? log.skill_id} | {log.status}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(log.created_at).toLocaleString()} | tools: {log.tools.join(", ") || "-"}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
              {logs.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No skill invocations for this phase.
                </Typography>
              )}
            </Stack>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
