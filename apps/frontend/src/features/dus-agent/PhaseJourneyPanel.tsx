import { Avatar, Box, Button, Card, CardContent, Chip, Stack, Typography } from "@mui/material";
import { AiPhase, PhaseAiTool } from "../../api/phase-ai.api";
import { PMV_COMPANION_TOOLS, PHASE_MISSION, getToolPresentation } from "./toolCatalog";

interface PhaseJourneyPanelProps {
  selectedAiPhase: AiPhase;
  projectPhase: string;
  phases?: {
    id: string;
    code: "IDEA" | "ANALYSIS" | "PMV" | "BUILD" | "SUPPORT";
    status: "NOT_STARTED" | "ACTIVE" | "BLOCKED" | "COMPLETED";
  }[];
  tools: PhaseAiTool[];
  selectedTools: string[];
  onSelectPhase: (phase: AiPhase) => void;
  onToggleTool: (toolId: string) => void;
  buildGateApproved: boolean;
}

const orderedPhases: AiPhase[] = ["IDEA", "ANALYSIS", "PMV", "BUILD", "SUPPORT"];

export function PhaseJourneyPanel({
  selectedAiPhase,
  projectPhase,
  phases,
  tools,
  selectedTools,
  onSelectPhase,
  onToggleTool,
  buildGateApproved,
}: PhaseJourneyPanelProps) {
  return (
    <Stack spacing={2}>
      <Typography color="text.secondary" variant="body2">
        DUS OS accompanies the user from IDEA to a presentable PMV, then enforces client approval before BUILD.
      </Typography>

      <Stack direction={{ xs: "column", md: "row" }} spacing={1} useFlexGap flexWrap="wrap">
        {orderedPhases.map((phase) => {
          const phaseState = phases?.find((item) => item.code === phase)?.status ?? "NOT_STARTED";
          return (
            <Button
              key={phase}
              variant={selectedAiPhase === phase ? "contained" : "outlined"}
              onClick={() => onSelectPhase(phase)}
            >
              {phase} ({phaseState})
            </Button>
          );
        })}
      </Stack>

      <Card variant="outlined">
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="subtitle1">Current Mission: {selectedAiPhase}</Typography>
            <Typography color="text.secondary" variant="body2">
              {PHASE_MISSION[selectedAiPhase]}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Chip label={`Project phase: ${projectPhase}`} size="small" />
              <Chip
                color={buildGateApproved ? "success" : "warning"}
                label={buildGateApproved ? "BUILD gate approved" : "BUILD gate pending (GO_NO_GO in PMV)"}
                size="small"
              />
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Typography variant="subtitle1">Connected Tools</Typography>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1} useFlexGap flexWrap="wrap">
        {tools.map((tool) => {
          const presentation = getToolPresentation(tool);
          const selected = selectedTools.includes(tool.id);
          return (
            <Card key={tool.id} variant="outlined" sx={{ width: { xs: "100%", md: 280 } }}>
              <CardContent>
                <Stack spacing={1}>
                  <Stack alignItems="center" direction="row" spacing={1}>
                    <Avatar src={presentation.logo} sx={{ width: 28, height: 28 }} variant="rounded" />
                    <Typography variant="subtitle2">{presentation.name}</Typography>
                  </Stack>
                  <Typography color="text.secondary" variant="body2">
                    {presentation.description}
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Button size="small" variant={selected ? "contained" : "outlined"} onClick={() => onToggleTool(tool.id)}>
                      {selected ? "Selected" : "Select"}
                    </Button>
                    <Button
                      size="small"
                      variant="text"
                      component="a"
                      href={presentation.website}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open
                    </Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          );
        })}
      </Stack>

      {selectedAiPhase === "PMV" ? (
        <Box>
          <Typography variant="subtitle1">PMV Companion Stack</Typography>
          <Typography color="text.secondary" variant="body2" sx={{ mb: 1 }}>
            Recommended tools for multi-agent PMV execution and integration.
          </Typography>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1} useFlexGap flexWrap="wrap">
            {PMV_COMPANION_TOOLS.map((tool) => (
              <Card key={tool.id} variant="outlined" sx={{ width: { xs: "100%", md: 280 } }}>
                <CardContent>
                  <Stack spacing={1}>
                    <Stack alignItems="center" direction="row" spacing={1}>
                      <Avatar src={tool.logo} sx={{ width: 24, height: 24 }} variant="rounded" />
                      <Typography variant="subtitle2">{tool.name}</Typography>
                    </Stack>
                    <Typography color="text.secondary" variant="body2">
                      {tool.description}
                    </Typography>
                    <Button size="small" variant="text" component="a" href={tool.website} target="_blank" rel="noreferrer">
                      Open
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Box>
      ) : null}
    </Stack>
  );
}
