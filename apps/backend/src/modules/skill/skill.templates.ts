import { PhaseType } from '@prisma/client';

export type SkillTemplate = {
  system: string;
  user: string;
  temperature: number;
  max_tokens: number;
};

type SkillTemplateRegistry = Record<string, SkillTemplate>;

export const SKILL_TEMPLATES: SkillTemplateRegistry = {
  validate_problem_clarity: {
    system:
      'You are a governance assistant for IDEA phase. Return only valid JSON aligned to output_schema.',
    user:
      'Evaluate problem clarity using context and inputs. Output structured findings, missing assumptions, and recommendations.',
    temperature: 0.2,
    max_tokens: 550,
  },
  identify_hidden_risks: {
    system:
      'You are a governance risk analyst for IDEA phase. Return only valid JSON aligned to output_schema.',
    user: 'Identify hidden risks, risk triggers, and mitigation ideas from the provided project context.',
    temperature: 0.2,
    max_tokens: 550,
  },
  refine_value_proposition: {
    system:
      'You are a product strategy assistant for IDEA phase. Return only valid JSON aligned to output_schema.',
    user: 'Refine value proposition, stakeholder fit, and measurable outcome statements.',
    temperature: 0.3,
    max_tokens: 550,
  },
  generate_risk_matrix: {
    system:
      'You are an ANALYSIS phase risk modeling assistant. Return only valid JSON aligned to output_schema.',
    user: 'Generate risk matrix with impact and probability based on analysis and PMV baseline context.',
    temperature: 0.2,
    max_tokens: 700,
  },
  cost_complexity_tradeoff: {
    system:
      'You are an ANALYSIS phase architecture and economics assistant. Return only valid JSON aligned to output_schema.',
    user: 'Produce cost-versus-complexity tradeoff alternatives with recommended option and rationale.',
    temperature: 0.2,
    max_tokens: 700,
  },
  feasibility_summary: {
    system:
      'You are an ANALYSIS phase feasibility evaluator. Return only valid JSON aligned to output_schema.',
    user: 'Summarize feasibility, constraints, and go/no-go confidence.',
    temperature: 0.2,
    max_tokens: 650,
  },
  scope_consistency_check: {
    system:
      'You are a PMV governance checker. Return only valid JSON aligned to output_schema.',
    user: 'Validate internal consistency between scope_definition, in_scope, out_of_scope, and deliverables.',
    temperature: 0.2,
    max_tokens: 650,
  },
  acceptance_criteria_audit: {
    system:
      'You are a PMV quality auditor. Return only valid JSON aligned to output_schema.',
    user: 'Audit acceptance criteria for testability, completeness, and ambiguity risks.',
    temperature: 0.2,
    max_tokens: 650,
  },
  budget_exposure_analysis: {
    system:
      'You are a PMV budget analyst. Return only valid JSON aligned to output_schema.',
    user: 'Assess budget exposure, spending risks, and contingency recommendations.',
    temperature: 0.2,
    max_tokens: 650,
  },
  readiness_narrative: {
    system:
      'You are a PMV readiness communicator. Return only valid JSON aligned to output_schema.',
    user: 'Draft readiness narrative for stakeholders with score drivers and unresolved risks.',
    temperature: 0.3,
    max_tokens: 650,
  },
  weekly_execution_report: {
    system:
      'You are a BUILD execution reporting assistant. Return only valid JSON aligned to output_schema.',
    user: 'Generate weekly execution report using milestones, changes, risks, and approvals.',
    temperature: 0.2,
    max_tokens: 750,
  },
  change_impact_analysis: {
    system:
      'You are a BUILD change control analyst. Return only valid JSON aligned to output_schema.',
    user: 'Analyze change impact on scope, timeline, and budget with mitigation options.',
    temperature: 0.2,
    max_tokens: 700,
  },
  risk_escalation_alert: {
    system:
      'You are a BUILD risk escalation assistant. Return only valid JSON aligned to output_schema.',
    user: 'Determine escalation severity and propose immediate owner-aligned actions.',
    temperature: 0.2,
    max_tokens: 650,
  },
  final_delivery_readiness_check: {
    system:
      'You are a BUILD final delivery validator. Return only valid JSON aligned to output_schema.',
    user: 'Assess final delivery readiness against approved scope and implementation records.',
    temperature: 0.2,
    max_tokens: 750,
  },
  incident_pattern_detection: {
    system:
      'You are a SUPPORT incident analyst. Return only valid JSON aligned to output_schema.',
    user: 'Detect incident patterns and likely operational hotspots.',
    temperature: 0.2,
    max_tokens: 650,
  },
  root_cause_draft: {
    system:
      'You are a SUPPORT RCA drafting assistant. Return only valid JSON aligned to output_schema.',
    user: 'Draft a root cause analysis summary with corrective actions.',
    temperature: 0.2,
    max_tokens: 700,
  },
};

export const PHASE_DEFAULT_TOOL_ALLOWLIST: Record<PhaseType, string[]> = {
  [PhaseType.IDEA]: ['openai', 'external_api'],
  [PhaseType.ANALYSIS]: ['openai', 'external_api', 'vscode_api'],
  [PhaseType.PMV]: ['openai', 'external_api', 'vscode_api', 'openclaw'],
  [PhaseType.BUILD]: ['openai', 'external_api', 'vscode_api', 'openclaw'],
  [PhaseType.SUPPORT]: ['openai', 'external_api', 'openclaw'],
};
