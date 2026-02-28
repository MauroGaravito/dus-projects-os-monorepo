import { useEffect, useState } from "react";
import {
  Alert,
  Card,
  CardContent,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { listSupportEvents } from "../api/support.api";
import { SupportEvent } from "../types/support";

interface SupportEventsProps {
  projectId: string;
}

function formatDate(value?: string | null) {
  if (!value) {
    return "-";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleDateString();
}

export function SupportEvents({ projectId }: SupportEventsProps) {
  const [events, setEvents] = useState<SupportEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const data = await listSupportEvents(projectId);
        if (!isMounted) {
          return;
        }
        setEvents(data);
        setError(null);
      } catch (err) {
        if (!isMounted) {
          return;
        }
        setError(err instanceof Error ? err.message : "Request failed");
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
  }, [projectId]);

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="subtitle1">Support Events</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          {loading ? (
            <Typography color="text.secondary">Loading support events...</Typography>
          ) : events.length ? (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Type</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Created</TableCell>
                  <TableCell>Created By</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {events.map((event) => (
                  <TableRow key={event.support_event_id}>
                    <TableCell>{event.type}</TableCell>
                    <TableCell>{event.title}</TableCell>
                    <TableCell>{event.description}</TableCell>
                    <TableCell>{formatDate(event.created_at)}</TableCell>
                    <TableCell>{event.created_by}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Typography color="text.secondary">No support events found for this project.</Typography>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
