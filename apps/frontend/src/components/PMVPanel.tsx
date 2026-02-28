import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Divider, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { getErrorMessage } from "../api/axios";
import { updateProject } from "../api/projects.api";
import { createTimeEntry, listTimeEntries, TimeEntry } from "../api/time-entries.api";
import { ActionItem } from "./ActionItem";
import { Panel } from "./Panel";
import { StatBox } from "./StatBox";
import { TimeEntriesList } from "./TimeEntriesList";

interface PMVPanelProps {
  projectId: string;
  projectName: string;
  projectPhase: string;
  expectedDurationValue?: number | null;
  expectedDurationUnit?: string | null;
  estimatedBudgetAmount?: number | string | null;
  estimatedBudgetCurrency?: string | null;
  approvedBudgetAmount?: number | string | null;
  elapsedTime?: number | null;
  onSaved?: () => void;
}

export function PMVPanel({
  projectId,
  projectName,
  projectPhase,
  expectedDurationValue,
  expectedDurationUnit,
  estimatedBudgetAmount,
  estimatedBudgetCurrency,
  approvedBudgetAmount,
  elapsedTime,
  onSaved,
}: PMVPanelProps) {
  const normalizedDurationValue =
    typeof expectedDurationValue === "string" ? Number(expectedDurationValue) : expectedDurationValue ?? null;
  const normalizedBudgetAmount =
    typeof estimatedBudgetAmount === "string" ? Number(estimatedBudgetAmount) : estimatedBudgetAmount ?? null;
  const normalizedApprovedBudget =
    typeof approvedBudgetAmount === "string" ? Number(approvedBudgetAmount) : approvedBudgetAmount ?? null;
  const normalizedDurationUnit = expectedDurationUnit ? expectedDurationUnit.toLowerCase() : "";

  const setupComplete = useMemo(() => {
    const durationValid =
      normalizedDurationValue !== null &&
      Number.isFinite(normalizedDurationValue) &&
      normalizedDurationValue > 0;
    const unitValid = Boolean(expectedDurationUnit?.trim());
    const budgetValid =
      normalizedBudgetAmount !== null &&
      Number.isFinite(normalizedBudgetAmount) &&
      normalizedBudgetAmount >= 0;
    const currencyValid = Boolean(estimatedBudgetCurrency?.trim());
    return durationValid && unitValid && budgetValid && currencyValid;
  }, [expectedDurationUnit, estimatedBudgetCurrency, normalizedBudgetAmount, normalizedDurationValue]);

  const [saved, setSaved] = useState(() => setupComplete);
  const [durationValue, setDurationValue] = useState(() =>
    normalizedDurationValue !== null && Number.isFinite(normalizedDurationValue)
      ? String(normalizedDurationValue)
      : "",
  );
  const [durationUnit, setDurationUnit] = useState(() => normalizedDurationUnit);
  const [budgetAmount, setBudgetAmount] = useState(() =>
    normalizedBudgetAmount !== null && Number.isFinite(normalizedBudgetAmount)
      ? String(normalizedBudgetAmount)
      : "",
  );
  const [budgetCurrency, setBudgetCurrency] = useState(() => estimatedBudgetCurrency ?? "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [timeEntriesLoading, setTimeEntriesLoading] = useState(false);
  const [timeEntriesError, setTimeEntriesError] = useState<string | null>(null);
  const [timeEntryHours, setTimeEntryHours] = useState("");
  const [timeEntryNote, setTimeEntryNote] = useState("");
  const [timeEntrySaving, setTimeEntrySaving] = useState(false);

  useEffect(() => {
    setSaved(setupComplete);
    setDirty(false);
  }, [projectId, setupComplete]);

  useEffect(() => {
    if (dirty || saved) {
      return;
    }
    setDurationValue(
      normalizedDurationValue !== null && Number.isFinite(normalizedDurationValue)
        ? String(normalizedDurationValue)
        : "",
    );
    setDurationUnit(normalizedDurationUnit);
    setBudgetAmount(
      normalizedBudgetAmount !== null && Number.isFinite(normalizedBudgetAmount)
        ? String(normalizedBudgetAmount)
        : "",
    );
    setBudgetCurrency(estimatedBudgetCurrency ?? "");
  }, [
    dirty,
    estimatedBudgetCurrency,
    expectedDurationUnit,
    normalizedBudgetAmount,
    normalizedDurationUnit,
    normalizedDurationValue,
    saved,
  ]);

  const isLocked = setupComplete || saved;
  const isEditable = projectPhase === "PMV" && !isLocked;
  const durationValueNumber = Number(durationValue);
  const budgetAmountNumber = Number(budgetAmount);
  const durationValid = Number.isFinite(durationValueNumber) && durationValueNumber > 0;
  const budgetValid = Number.isFinite(budgetAmountNumber) && budgetAmountNumber >= 0;
  const canSubmit =
    isEditable &&
    durationValid &&
    Boolean(durationUnit.trim()) &&
    budgetValid &&
    Boolean(budgetCurrency.trim());

  const durationDisplay = durationValue ? durationValue : "Pending";
  const durationUnitDisplay = durationUnit ? durationUnit : "days / weeks";
  const budgetDisplay = budgetAmount ? budgetAmount : "Pending";
  const budgetCurrencyDisplay = budgetCurrency ? budgetCurrency : "currency";

  const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

  const getDurationPercent = () => {
    if (!durationValid) {
      return 20;
    }
    if (elapsedTime !== null && elapsedTime !== undefined && elapsedTime >= 0) {
      return clampPercent((elapsedTime / durationValueNumber) * 100);
    }
    return 100;
  };

  const getBudgetPercent = () => {
    if (!budgetValid) {
      return 20;
    }
    if (normalizedApprovedBudget !== null && Number.isFinite(normalizedApprovedBudget) && normalizedApprovedBudget > 0) {
      return clampPercent((budgetAmountNumber / normalizedApprovedBudget) * 100);
    }
    return 100;
  };

  const durationPercent = getDurationPercent();
  const budgetPercent = getBudgetPercent();

  const loadTimeEntries = useCallback(async () => {
    if (projectPhase !== "PMV") {
      return;
    }
    setTimeEntriesLoading(true);
    try {
      const data = await listTimeEntries(projectId, "PMV");
      setTimeEntries(data);
      setTimeEntriesError(null);
    } catch (err) {
      setTimeEntriesError(getErrorMessage(err));
    } finally {
      setTimeEntriesLoading(false);
    }
  }, [projectId, projectPhase]);

  useEffect(() => {
    loadTimeEntries();
  }, [loadTimeEntries]);

  const totalHours = useMemo(() => {
    return timeEntries.reduce((sum, entry) => sum + (Number(entry.hours) || 0), 0);
  }, [timeEntries]);

  const timeStatus = useMemo(() => {
    if (!normalizedDurationValue || normalizedDurationValue <= 0) {
      return "-";
    }
    return totalHours <= normalizedDurationValue
      ? "Dentro del tiempo esperado"
      : "Excede el tiempo esperado";
  }, [normalizedDurationValue, totalHours]);

  const handleAddTimeEntry = async () => {
    const hoursValue = Number(timeEntryHours);
    if (!Number.isFinite(hoursValue) || hoursValue <= 0) {
      return;
    }
    setTimeEntrySaving(true);
    try {
      const payload = {
        hours: hoursValue,
        note: timeEntryNote.trim() || undefined,
      };
      const created = await createTimeEntry(projectId, payload);
      setTimeEntries((prev) => [...prev, created]);
      setTimeEntryHours("");
      setTimeEntryNote("");
      setTimeEntriesError(null);
    } catch (err) {
      setTimeEntriesError(getErrorMessage(err));
    } finally {
      setTimeEntrySaving(false);
    }
  };

  const handleSave = async () => {
    if (!canSubmit) {
      return;
    }
    setSaving(true);
    try {
      const payload = {
        expected_duration_value: durationValueNumber,
        expected_duration_unit: durationUnit.trim().toLowerCase(),
        estimated_budget_amount: budgetAmountNumber,
        estimated_budget_currency: budgetCurrency.trim().toUpperCase(),
      };
      await updateProject(projectId, payload);
      setDirty(false);
      setSaved(true);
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
      <Stack spacing={3}>
        <Stack spacing={0.5}>
          <Typography variant="subtitle1">PMV Workspace</Typography>
          <Typography color="text.secondary">
            Timebox the PMV and lock a learning budget before any execution work begins.
          </Typography>
        </Stack>

        {saved || setupComplete ? (
          <Alert severity="success">PMV setup completed.</Alert>
        ) : (
          <Alert severity="info">Complete the PMV setup checkpoint to unlock the workspace.</Alert>
        )}
        {error && <Alert severity="error">{error}</Alert>}
        {projectPhase !== "PMV" && (
          <Alert severity="warning">PMV setup is read-only until the project phase is set to PMV.</Alert>
        )}

        <div className="pmv-checkpoint">
          <div className="pmv-checkpoint__header">
            <div>
              <Typography variant="subtitle2">PMV Setup Checkpoint</Typography>
              <Typography color="text.secondary">
                {projectName} - Phase PMV
              </Typography>
            </div>
            <div className="pmv-checkpoint__badge">{setupComplete ? "Completed" : "Required"}</div>
          </div>

          <div className="pmv-checkpoint__layout">
            <Typography color="text.secondary">
              Define the PMV timebox and learning budget. These values guide scope and spend discipline.
            </Typography>
            <div className="pmv-checkpoint__meta-grid">
              <div className="pmv-checkpoint__meta-card">
                <div className="pmv-checkpoint__meta-label">Project</div>
                <div className="pmv-checkpoint__meta-value">{projectName}</div>
              </div>
              <div className="pmv-checkpoint__meta-card">
                <div className="pmv-checkpoint__meta-label">Phase</div>
                <div className="pmv-checkpoint__meta-value">PMV</div>
              </div>
              <div className="pmv-checkpoint__meta-card">
                <div className="pmv-checkpoint__meta-label">Checkpoint</div>
                <div className="pmv-checkpoint__meta-value">{setupComplete ? "Completed" : "Required"}</div>
              </div>
            </div>
          </div>

          <div className="pmv-checkpoint__viz">
            <div className={`pmv-checkpoint__viz-card ${durationValue ? "is-ready" : ""}`}>
              <div className="pmv-checkpoint__gauge" aria-hidden="true">
                <span style={{ ["--pmv-gauge-rotation" as string]: `${-40 + (durationPercent / 100) * 80}deg` }} />
              </div>
              <div className="pmv-checkpoint__viz-label">Expected Duration</div>
              <div className="pmv-checkpoint__viz-value">
                {durationDisplay} {durationValue ? durationUnitDisplay : ""}
              </div>
              <div className="pmv-checkpoint__viz-meter">
                <span style={{ width: `${durationPercent}%` }} />
              </div>
            </div>
            <div className={`pmv-checkpoint__viz-card ${budgetAmount ? "is-ready" : ""}`}>
              <div className="pmv-checkpoint__gauge" aria-hidden="true">
                <span style={{ ["--pmv-gauge-rotation" as string]: `${-40 + (budgetPercent / 100) * 80}deg` }} />
              </div>
              <div className="pmv-checkpoint__viz-label">Estimated Budget</div>
              <div className="pmv-checkpoint__viz-value">
                {budgetDisplay} {budgetAmount ? budgetCurrencyDisplay : ""}
              </div>
              <div className="pmv-checkpoint__viz-meta">Budget currency: {budgetCurrencyDisplay}</div>
              <div className="pmv-checkpoint__viz-meter">
                <span style={{ width: `${budgetPercent}%` }} />
              </div>
            </div>
          </div>

          <div className="pmv-setup-grid">
            <div className="pmv-setup-card">
              <TextField
                label="Expected Duration"
                type="number"
                inputProps={{ min: 1 }}
                autoComplete="off"
                value={durationValue}
                onChange={(event) => {
                  setDurationValue(event.target.value);
                  setDirty(true);
                  setSaved(false);
                }}
                disabled={!isEditable || saving}
                required
                helperText="Timebox for the PMV learning loop."
                size="small"
              />
            </div>
            <div className="pmv-setup-card">
              <TextField
                select
                label="Duration Unit"
                value={durationUnit}
                autoComplete="off"
                onChange={(event) => {
                  setDurationUnit(event.target.value);
                  setDirty(true);
                  setSaved(false);
                }}
                disabled={!isEditable || saving}
                required
                helperText="Choose days or weeks."
                size="small"
              >
                <MenuItem value="days">Days</MenuItem>
                <MenuItem value="weeks">Weeks</MenuItem>
              </TextField>
            </div>
            <div className="pmv-setup-card">
              <TextField
                label="Estimated Budget"
                type="number"
                inputProps={{ min: 0 }}
                autoComplete="off"
                value={budgetAmount}
                onChange={(event) => {
                  setBudgetAmount(event.target.value);
                  setDirty(true);
                  setSaved(false);
                }}
                disabled={!isEditable || saving}
                required
                helperText="Learning budget for PMV execution."
                size="small"
              />
            </div>
            <div className="pmv-setup-card">
              <TextField
                label="Budget Currency"
                value={budgetCurrency}
                autoComplete="off"
                onChange={(event) => {
                  setBudgetCurrency(event.target.value);
                  setDirty(true);
                  setSaved(false);
                }}
                disabled={!isEditable || saving}
                required
                helperText="Currency code."
                size="small"
              />
            </div>
          </div>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="flex-end">
            <Button variant="contained" onClick={handleSave} disabled={!canSubmit || saving}>
              Save PMV Setup
            </Button>
          </Stack>
        </div>

        {setupComplete ? (
          <>
            <div className="pmv-grid">
              <StatBox label="Phase Focus" value="PMV" meta="Prototype / validate" accent="info" />
              <StatBox label="Cadence" value="Ship Learnings" meta="Fast feedback loops" accent="warning" />
              <StatBox label="Budget Mode" value="Controlled" meta="Learning budget" accent="success" />
              <StatBox label="Exit Gate" value="Evidence" meta="Ready for Build" accent="info" />
            </div>

            <div className="pmv-pulse">
              <ActionItem
                title="Confirm PMV scope"
                meta="Keep it tight to core hypotheses."
                status="info"
              />
              <ActionItem
                title="Prepare research plan"
                meta="Decide how learnings will be captured."
                status="warning"
              />
              <ActionItem
                title="Align stakeholders"
                meta="Share timebox and budget constraints."
                status="success"
              />
            </div>

            <div className="pmv-time-panel">
              <div className="pmv-time-panel__header">
                <div>
                  <Typography variant="subtitle2">PMV Time Entries</Typography>
                  <Typography color="text.secondary">A lightweight log of manual hours.</Typography>
                </div>
              </div>

              <Divider sx={{ borderColor: "rgba(148, 163, 184, 0.2)" }} />

              <div className="pmv-time-panel__form">
                <TextField
                  label="Hours"
                  type="number"
                  inputProps={{ min: 0, step: 0.25 }}
                  value={timeEntryHours}
                  onChange={(event) => setTimeEntryHours(event.target.value)}
                  autoComplete="off"
                  size="small"
                />
                <TextField
                  label="Note (optional)"
                  value={timeEntryNote}
                  onChange={(event) => setTimeEntryNote(event.target.value)}
                  autoComplete="off"
                  size="small"
                />
                <Button
                  variant="contained"
                  onClick={handleAddTimeEntry}
                  disabled={timeEntrySaving || !timeEntryHours.trim()}
                >
                  Add Entry
                </Button>
              </div>

              <div className="pmv-time-panel__summary">
                <div className="pmv-time-panel__summary-item">
                  <div className="pmv-time-panel__summary-label">Total hours</div>
                  <div className="pmv-time-panel__summary-value">{totalHours.toFixed(2)}</div>
                </div>
                <div className="pmv-time-panel__summary-item">
                  <div className="pmv-time-panel__summary-label">Expected duration</div>
                  <div className="pmv-time-panel__summary-value">
                    {normalizedDurationValue ?? "-"} {normalizedDurationUnit || ""}
                  </div>
                </div>
                <div className="pmv-time-panel__summary-item">
                  <div className="pmv-time-panel__summary-label">Status</div>
                  <div className="pmv-time-panel__summary-value">{timeStatus}</div>
                </div>
              </div>

              <div className="pmv-time-panel__list">
                <TimeEntriesList
                  entries={timeEntries}
                  loading={timeEntriesLoading}
                  error={timeEntriesError}
                  emptyMessage="No entries yet."
                />
              </div>
            </div>
          </>
        ) : null}
      </Stack>
    </Panel>
  );
}
