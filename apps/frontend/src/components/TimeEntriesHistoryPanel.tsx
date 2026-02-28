import { useCallback, useEffect, useState } from "react";
import { Stack, Typography } from "@mui/material";
import { getErrorMessage } from "../api/axios";
import { listTimeEntries, TimeEntry } from "../api/time-entries.api";
import { Panel } from "./Panel";
import { TimeEntriesList } from "./TimeEntriesList";

interface TimeEntriesHistoryPanelProps {
  projectId: string;
  phase: string;
  title?: string;
}

export function TimeEntriesHistoryPanel({ projectId, phase, title }: TimeEntriesHistoryPanelProps) {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listTimeEntries(projectId, phase);
      setEntries(data);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [phase, projectId]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  return (
    <Panel>
      <Stack spacing={2}>
        <Stack spacing={0.5}>
          <Typography variant="subtitle2">{title ?? "Time Entries"}</Typography>
          <Typography color="text.secondary">Read-only history for this phase.</Typography>
        </Stack>
        <div className="pmv-time-panel__list">
          <TimeEntriesList
            entries={entries}
            loading={loading}
            error={error}
            emptyMessage="No time entries recorded for this phase."
          />
        </div>
      </Stack>
    </Panel>
  );
}
