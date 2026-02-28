import { Alert, Stack, Typography } from "@mui/material";
import { TimeEntry } from "../api/time-entries.api";

interface TimeEntriesListProps {
  entries: TimeEntry[];
  loading: boolean;
  error?: string | null;
  emptyMessage: string;
}

function formatEntryDate(value?: string | null) {
  if (!value) {
    return "-";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString();
}

export function TimeEntriesList({ entries, loading, error, emptyMessage }: TimeEntriesListProps) {
  if (loading) {
    return <Typography color="text.secondary">Loading entries...</Typography>;
  }

  if (error) {
    return <Alert severity="warning">{error}</Alert>;
  }

  if (!entries.length) {
    return <Typography color="text.secondary">{emptyMessage}</Typography>;
  }

  return (
    <Stack spacing={1}>
      {entries.map((entry) => (
        <div key={entry.time_entry_id} className="pmv-time-panel__row">
          <div className="pmv-time-panel__cell">
            <div className="pmv-time-panel__cell-label">Date</div>
            <div className="pmv-time-panel__cell-value">{formatEntryDate(entry.created_at)}</div>
          </div>
          <div className="pmv-time-panel__cell">
            <div className="pmv-time-panel__cell-label">Hours</div>
            <div className="pmv-time-panel__cell-value">{entry.hours}</div>
          </div>
          <div className="pmv-time-panel__cell">
            <div className="pmv-time-panel__cell-label">Note</div>
            <div className="pmv-time-panel__cell-value">{entry.note || "-"}</div>
          </div>
        </div>
      ))}
    </Stack>
  );
}
