import { Card, CardContent, Chip, Stack, Typography } from "@mui/material";
import { Project } from "../types/project";

interface ProjectHeaderProps {
  project: Project;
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

export function ProjectHeader({ project }: ProjectHeaderProps) {
  const activePhase = project.phases?.find((phase) => phase.status === "ACTIVE");
  return (
    <Card
      variant="outlined"
      sx={{
        background: "linear-gradient(135deg, rgba(27,58,87,0.08), rgba(209,122,34,0.08))",
      }}
    >
      <CardContent>
        <Stack spacing={2}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }}>
            <div>
              <Typography variant="h4">{project.name}</Typography>
              <Typography color="text.secondary">{project.project_code}</Typography>
              <Typography color="text.secondary">Client: {project.client_id}</Typography>
            </div>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label={activePhase?.code ?? "-"} color="primary" variant="outlined" />
              <Chip label={project.state} color="secondary" variant="outlined" />
              {project.is_standby ? <Chip label="Standby" /> : null}
            </Stack>
          </Stack>
          <Typography color="text.secondary">Last Updated: {formatDate(project.updated_at)}</Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
