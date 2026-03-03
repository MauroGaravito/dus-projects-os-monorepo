import { AiPhase, PhaseAiTool } from "../../api/phase-ai.api";

export interface ToolPresentation {
  id: string;
  name: string;
  description: string;
  website: string;
  logo: string;
}

export const TOOL_PRESENTATION: Record<string, ToolPresentation> = {
  vscode_api: {
    id: "vscode_api",
    name: "VS Code",
    description: "Code navigation, workspace inspection, and quality checks.",
    website: "https://code.visualstudio.com/",
    logo: "https://cdn.simpleicons.org/visualstudiocode/007ACC",
  },
  openclaw: {
    id: "openclaw",
    name: "OpenClaw",
    description: "Execution playbooks and delivery orchestration helper.",
    website: "https://github.com/",
    logo: "https://img.icons8.com/fluency/48/robot-2.png",
  },
  external_api: {
    id: "external_api",
    name: "External API Toolkit",
    description: "Market, cost, and stakeholder context enrichment.",
    website: "https://www.postman.com/",
    logo: "https://cdn.simpleicons.org/postman/FF6C37",
  },
};

export const PMV_COMPANION_TOOLS: ToolPresentation[] = [
  {
    id: "codex",
    name: "OpenAI Codex",
    description: "Build and refactor tasks across monorepos.",
    website: "https://openai.com/codex/",
    logo: "https://cdn.simpleicons.org/openai/412991",
  },
  {
    id: "gemini",
    name: "Gemini",
    description: "Alternative agent for review and exploration flows.",
    website: "https://gemini.google.com/",
    logo: "https://cdn.simpleicons.org/googlegemini/8E75B2",
  },
  {
    id: "github",
    name: "GitHub",
    description: "Version control, PR governance, and CI visibility.",
    website: "https://github.com/",
    logo: "https://cdn.simpleicons.org/github/181717",
  },
];

export const PHASE_MISSION: Record<AiPhase, string> = {
  IDEA: "Shape a concrete problem and a clear first solution hypothesis.",
  ANALYSIS: "Validate feasibility, constraints, cost-time tradeoffs, and risks.",
  PMV: "Define scope and deliverables for a client-presentable PMV.",
  BUILD: "Execute implementation with traceability and delivery confidence.",
  SUPPORT: "Capture post-delivery learning, incidents, and improvement loops.",
};

export function getToolPresentation(tool: PhaseAiTool): ToolPresentation {
  return (
    TOOL_PRESENTATION[tool.id] ?? {
      id: tool.id,
      name: tool.label,
      description: "Phase-specific AI connector.",
      website: "https://github.com/",
      logo: "https://img.icons8.com/fluency/48/puzzle.png",
    }
  );
}
