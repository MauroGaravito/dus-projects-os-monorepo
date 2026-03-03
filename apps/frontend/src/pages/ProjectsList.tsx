import { useEffect, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { createProject, listProjects } from "../api/projects.api";
import { clearToken, getToken } from "../auth/auth.store";
import { Project } from "../types/project";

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

function formatMoney(amount?: number | string | null, currency?: string | null) {
  if (amount === undefined || amount === null) {
    return "-";
  }
  const numeric = typeof amount === "string" ? amount : amount.toFixed(2);
  return currency ? `${numeric} ${currency}` : numeric;
}

export function ProjectsList() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const getOwnerIdFromToken = (): string | null => {
    const token = getToken();
    if (!token) {
      return null;
    }
    const payload = token.split(".")[1];
    if (!payload) {
      return null;
    }
    try {
      const decoded = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
      const data = JSON.parse(decoded) as { user_id?: string; sub?: string };
      return data.user_id ?? data.sub ?? null;
    } catch {
      return null;
    }
  };

  const handleLogout = () => {
    clearToken();
    navigate("/login", { replace: true });
  };

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [clientId, setClientId] = useState("");

  const loadProjects = async () => {
    try {
      const data = await listProjects();
      setProjects(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const load = async () => {
      await loadProjects();
    };
    load();
  }, []);

  const handleCreate = async () => {
    if (!name.trim() || !description.trim()) {
      return;
    }
    const ownerId = getOwnerIdFromToken();
    if (!ownerId) {
      setError("Unable to resolve the logged-in user. Please log in again.");
      return;
    }
    setCreating(true);
    try {
      await createProject({
        name: name.trim(),
        description: description.trim(),
        client_id: clientId.trim() || "UNDEFINED",
        owner_id: ownerId,
      });
      setCreateOpen(false);
      setName("");
      setDescription("");
      setClientId("");
      await loadProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setCreating(false);
    }
  };

  const getStateClass = (state: string) => {
    switch (state) {
      case "ACTIVE":
        return "project-card--active";
      case "ON_HOLD":
        return "project-card--hold";
      case "CANCELLED":
        return "project-card--cancelled";
      case "DRAFT":
      default:
        return "project-card--draft";
    }
  };

  return (
    <Container sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="space-between" alignItems={{ sm: "center" }}>
          <Typography variant="h4">Projects</Typography>
          <Stack direction="row" spacing={2}>
            <Button variant="outlined" onClick={handleLogout}>
              Logout
            </Button>
            <Button variant="contained" onClick={() => setCreateOpen(true)}>
              + New Project
            </Button>
          </Stack>
        </Stack>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <Typography color="text.secondary">Loading projects...</Typography>
        ) : projects.length ? (
          <Grid container spacing={2}>
            {projects.map((project) => {
              const activePhase = project.phases?.find((phase) => phase.status === "ACTIVE");
              const phaseLabel = activePhase?.code ?? project.phase?.toUpperCase() ?? "-";
              return (
                <Grid item xs={12} md={6} lg={4} key={project.project_id}>
                  <Card variant="outlined" className={`project-card ${getStateClass(project.state)}`}>
                    <CardActionArea component={RouterLink} to={`/projects/${project.project_id}`}>
                      <CardContent>
                        <Stack spacing={1}>
                          <Typography variant="h6">{project.name}</Typography>
                          <Typography color="text.secondary">Client: {project.client_id}</Typography>
                          <Typography color="text.secondary">Phase: {phaseLabel}</Typography>
                          <Typography color="text.secondary">State: {project.state}</Typography>
                          <Typography color="text.secondary">
                            Estimated Budget: {formatMoney(project.estimated_budget_amount, project.estimated_budget_currency)}
                          </Typography>
                          <Typography color="text.secondary">
                            Approved Budget: {formatMoney(project.approved_budget_amount, project.approved_budget_currency)}
                          </Typography>
                          <Typography color="text.secondary">Last Updated: {formatDate(project.updated_at)}</Typography>
                        </Stack>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        ) : (
          <Typography color="text.secondary">No projects found.</Typography>
        )}
      </Stack>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>New Project</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Project Name" value={name} onChange={(event) => setName(event.target.value)} />
            <TextField
              label="Description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              multiline
              minRows={2}
            />
            <TextField
              label="Client / Organisation"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              placeholder="ACME Mining, DUS Internal, Confidential Client"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={!name.trim() || !description.trim() || creating}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}









