import {
  AiDecisionStyle,
  AiVerbosity,
  AnalysisDecision,
  ApprovalDecision,
  ApprovalStatus,
  ApprovalType,
  ConfidenceLevel,
  DurationUnit,
  PhaseStatus,
  PhaseType,
  ProjectState,
  Prisma,
  UserRole,
  PrismaClient,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function ensureAdminUser(adminEmail: string, adminPassword: string) {
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  return prisma.user.create({
    data: {
      email: adminEmail,
      password_hash: passwordHash,
      role: UserRole.ADMIN,
      is_active: true,
    },
  });
}

async function ensureDemoProject(ownerId: string) {
  const code = 'PRJ-2026-9001';
  const existingProject = await prisma.project.findUnique({
    where: { project_code: code },
  });

  const project = existingProject
    ? await prisma.project.update({
        where: { project_code: code },
        data: {
          owner_id: ownerId,
          updated_by: ownerId,
          name: existingProject.name || 'FSDE Engine v1',
          description:
            existingProject.description || 'Deterministic governance demo project for MVP v1',
          client_id: existingProject.client_id || 'DUS-LABS',
          estimated_budget_amount: existingProject.estimated_budget_amount ?? 15000,
          estimated_budget_currency: existingProject.estimated_budget_currency ?? 'USD',
          expected_duration_value: existingProject.expected_duration_value ?? 8,
          expected_duration_unit:
            existingProject.expected_duration_unit ?? DurationUnit.WEEKS,
        },
      })
    : await prisma.project.create({
        data: {
          project_code: code,
          name: 'FSDE Engine v1',
          description: 'Deterministic governance demo project for MVP v1',
          client_id: 'DUS-LABS',
          owner_id: ownerId,
          created_by: ownerId,
          updated_by: ownerId,
          phase: PhaseType.PMV,
          state: ProjectState.ACTIVE,
          estimated_budget_amount: 15000,
          estimated_budget_currency: 'USD',
          expected_duration_value: 8,
          expected_duration_unit: DurationUnit.WEEKS,
          phases: {
            createMany: {
              data: [
                {
                  phase_type: PhaseType.IDEA,
                  status: PhaseStatus.COMPLETED,
                  problem_statement:
                    'Teams start projects without structured governance.',
                  initial_idea:
                    'Implement strict gated workflow with formal approvals.',
                  early_risks: 'Scope creep and weak stakeholder alignment.',
                },
                {
                  phase_type: PhaseType.ANALYSIS,
                  status: PhaseStatus.COMPLETED,
                },
                {
                  phase_type: PhaseType.PMV,
                  status: PhaseStatus.ACTIVE,
                  scope_definition: 'Governance engine for IDEA to PMV control.',
                  in_scope: 'Phase sequencing, approvals, PMV setup.',
                },
                { phase_type: PhaseType.BUILD, status: PhaseStatus.NOT_STARTED },
                { phase_type: PhaseType.SUPPORT, status: PhaseStatus.NOT_STARTED },
              ],
            },
          },
        },
      });

  const existingPhaseTypes = new Set(
    (
      await prisma.phase.findMany({
        where: { project_id: project.project_id },
        select: { phase_type: true },
      })
    ).map((phase) => phase.phase_type),
  );

  const missingPhases = [
    PhaseType.IDEA,
    PhaseType.ANALYSIS,
    PhaseType.PMV,
    PhaseType.BUILD,
    PhaseType.SUPPORT,
  ].filter((phaseType) => !existingPhaseTypes.has(phaseType));

  for (const phaseType of missingPhases) {
    await prisma.phase.create({
      data: {
        project_id: project.project_id,
        phase_type: phaseType,
        status:
          phaseType === PhaseType.IDEA || phaseType === PhaseType.ANALYSIS
            ? PhaseStatus.COMPLETED
            : phaseType === PhaseType.PMV
              ? PhaseStatus.ACTIVE
              : PhaseStatus.NOT_STARTED,
      },
    });
  }

  const [ideaPhase, analysisPhase, pmvPhase] = await Promise.all([
    prisma.phase.findFirst({ where: { project_id: project.project_id, phase_type: PhaseType.IDEA } }),
    prisma.phase.findFirst({ where: { project_id: project.project_id, phase_type: PhaseType.ANALYSIS } }),
    prisma.phase.findFirst({ where: { project_id: project.project_id, phase_type: PhaseType.PMV } }),
  ]);

  if (!ideaPhase || !analysisPhase || !pmvPhase) {
    throw new Error('Failed to initialize demo phases');
  }

  const allPhases = await prisma.phase.findMany({
    where: { project_id: project.project_id },
    select: { phase_type: true, status: true },
  });
  const activePhases = allPhases.filter((phase) => phase.status === PhaseStatus.ACTIVE);
  if (activePhases.length > 0) {
    const winner =
      activePhases.find((phase) => phase.phase_type === PhaseType.SUPPORT) ??
      activePhases.find((phase) => phase.phase_type === PhaseType.BUILD) ??
      activePhases.find((phase) => phase.phase_type === PhaseType.PMV) ??
      activePhases.find((phase) => phase.phase_type === PhaseType.ANALYSIS) ??
      activePhases.find((phase) => phase.phase_type === PhaseType.IDEA);
    if (!winner) {
      return;
    }
    if (project.phase !== winner.phase_type) {
      await prisma.project.update({
        where: { project_id: project.project_id },
        data: { phase: winner.phase_type },
      });
    }
  }

  await prisma.phase.update({
    where: { phase_id: ideaPhase.phase_id },
    data: {
      problem_statement:
        ideaPhase.problem_statement ?? 'Teams start projects without structured governance.',
      initial_idea:
        ideaPhase.initial_idea ?? 'Implement strict gated workflow with formal approvals.',
      early_risks: ideaPhase.early_risks ?? 'Scope creep and weak stakeholder alignment.',
    },
  });

  await prisma.phase.update({
    where: { phase_id: analysisPhase.phase_id },
    data: {
      requirements_summary:
        analysisPhase.requirements_summary ?? 'MVP must enforce governance rules on backend.',
      technical_analysis:
        analysisPhase.technical_analysis ??
        'NestJS + Prisma with strict phase/approval guards.',
      risk_assessment:
        analysisPhase.risk_assessment ??
        'Weak enforcement if roles and approval states are not validated.',
      cost_time_estimates:
        analysisPhase.cost_time_estimates ?? '2 week PMV, low infrastructure cost.',
    },
  });

  await prisma.phase.update({
    where: { phase_id: pmvPhase.phase_id },
    data: {
      scope_definition:
        pmvPhase.scope_definition ?? 'Governance engine for IDEA to PMV control.',
      in_scope: pmvPhase.in_scope ?? 'Phase sequencing, approvals, PMV setup.',
    },
  });

  await prisma.idea.upsert({
    where: { project_id: project.project_id },
    create: {
      project_id: project.project_id,
      description: 'Proof of value for disciplined governance and gate control.',
      sources: {
        source: 'internal',
      },
    },
    update: {
      description: 'Proof of value for disciplined governance and gate control.',
      sources: {
        source: 'internal',
      },
    },
  });

  await prisma.analysis.upsert({
    where: { project_id: project.project_id },
    create: {
      project_id: project.project_id,
      requirements_summary: 'MVP must enforce governance rules on backend.',
      technical_analysis: 'NestJS + Prisma with strict phase/approval guards.',
      risk_assessment: 'Weak enforcement if roles and approval states are not validated.',
      cost_time_estimates: '2 week PMV, low infrastructure cost.',
      decision: AnalysisDecision.PROCEED_TO_MVP,
      decision_summary: 'Proceed with PMV implementation.',
      confidence_level: ConfidenceLevel.MEDIUM,
    },
    update: {
      requirements_summary: 'MVP must enforce governance rules on backend.',
      technical_analysis: 'NestJS + Prisma with strict phase/approval guards.',
      risk_assessment: 'Weak enforcement if roles and approval states are not validated.',
      cost_time_estimates: '2 week PMV, low infrastructure cost.',
      decision: AnalysisDecision.PROCEED_TO_MVP,
      decision_summary: 'Proceed with PMV implementation.',
      confidence_level: ConfidenceLevel.MEDIUM,
    },
  });

  const existingGoNoGo = await prisma.approval.findFirst({
    where: {
      project_id: project.project_id,
      phase_id: analysisPhase.phase_id,
      approval_type: ApprovalType.GO_NO_GO,
      status: ApprovalStatus.APPROVED,
    },
  });
  if (!existingGoNoGo) {
    await prisma.approval.create({
      data: {
        project_id: project.project_id,
        phase_id: analysisPhase.phase_id,
        approval_type: ApprovalType.GO_NO_GO,
        status: ApprovalStatus.APPROVED,
        requested_by: ownerId,
        requested_at: new Date(),
        request_summary: 'Governance analysis completed and reviewed.',
        snapshot_data: { phase: 'ANALYSIS' },
        decided_by: ownerId,
        decided_at: new Date(),
        decision: ApprovalDecision.APPROVED,
        decision_comment: 'Approved for PMV progression.',
      },
    });
  }
}

async function ensureSkills() {
  const skills: Array<{
    name: string;
    phase: PhaseType;
    description: string;
    input_schema: Prisma.JsonObject;
    output_schema: Prisma.JsonObject;
    allowed_tools: string[];
    requires_user_approval: boolean;
  }> = [
    {
      name: 'validate_problem_clarity',
      phase: PhaseType.IDEA,
      description: 'Validate clarity, ambiguity, and actionability of problem statement.',
      input_schema: {
        type: 'object',
        properties: {
          focus_area: { type: 'string' },
        },
      },
      output_schema: {
        type: 'object',
        properties: {
          clarity_score: { type: 'number' },
          ambiguities: { type: 'array', items: { type: 'string' } },
          recommendations: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api'],
      requires_user_approval: true,
    },
    {
      name: 'identify_hidden_risks',
      phase: PhaseType.IDEA,
      description: 'Identify hidden risks from idea and problem framing.',
      input_schema: {
        type: 'object',
        properties: {
          stakeholder_focus: { type: 'string' },
        },
      },
      output_schema: {
        type: 'object',
        properties: {
          risks: { type: 'array', items: { type: 'string' } },
          mitigations: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api'],
      requires_user_approval: true,
    },
    {
      name: 'refine_value_proposition',
      phase: PhaseType.IDEA,
      description: 'Refine value proposition by persona and measurable outcomes.',
      input_schema: { type: 'object', properties: { target_persona: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          value_statement: { type: 'string' },
          outcomes: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api'],
      requires_user_approval: true,
    },
    {
      name: 'generate_risk_matrix',
      phase: PhaseType.ANALYSIS,
      description: 'Generate a structured impact/probability risk matrix.',
      input_schema: { type: 'object', properties: { horizon: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          risk_table: { type: 'array', items: { type: 'object' } },
          comments: { type: 'string' },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api'],
      requires_user_approval: true,
    },
    {
      name: 'cost_complexity_tradeoff',
      phase: PhaseType.ANALYSIS,
      description: 'Evaluate cost versus complexity tradeoffs.',
      input_schema: { type: 'object', properties: { constraints: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          options: { type: 'array', items: { type: 'object' } },
          recommendation: { type: 'string' },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api'],
      requires_user_approval: true,
    },
    {
      name: 'feasibility_summary',
      phase: PhaseType.ANALYSIS,
      description: 'Summarize feasibility and execution confidence.',
      input_schema: { type: 'object', properties: { assumption_set: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          feasibility: { type: 'string' },
          blockers: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api'],
      requires_user_approval: true,
    },
    {
      name: 'scope_consistency_check',
      phase: PhaseType.PMV,
      description: 'Check consistency between PMV scope components.',
      input_schema: { type: 'object', properties: { strict_mode: { type: 'boolean' } } },
      output_schema: {
        type: 'object',
        properties: {
          inconsistencies: { type: 'array', items: { type: 'string' } },
          fixes: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      requires_user_approval: true,
    },
    {
      name: 'acceptance_criteria_audit',
      phase: PhaseType.PMV,
      description: 'Audit acceptance criteria for testability and completeness.',
      input_schema: { type: 'object', properties: { quality_bar: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          score: { type: 'number' },
          gaps: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      requires_user_approval: true,
    },
    {
      name: 'budget_exposure_analysis',
      phase: PhaseType.PMV,
      description: 'Analyze budget exposure against PMV definition.',
      input_schema: { type: 'object', properties: { contingency_percent: { type: 'number' } } },
      output_schema: {
        type: 'object',
        properties: {
          exposure_level: { type: 'string' },
          key_drivers: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      requires_user_approval: true,
    },
    {
      name: 'readiness_narrative',
      phase: PhaseType.PMV,
      description: 'Generate PMV readiness narrative for stakeholders.',
      input_schema: { type: 'object', properties: { audience: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          narrative: { type: 'string' },
          decisions_required: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      requires_user_approval: true,
    },
    {
      name: 'weekly_execution_report',
      phase: PhaseType.BUILD,
      description: 'Create structured weekly execution report.',
      input_schema: { type: 'object', properties: { week_label: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          blockers: { type: 'array', items: { type: 'string' } },
          next_week_plan: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      requires_user_approval: true,
    },
    {
      name: 'change_impact_analysis',
      phase: PhaseType.BUILD,
      description: 'Assess impact of recent change log items.',
      input_schema: { type: 'object', properties: { change_window: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          impacts: { type: 'array', items: { type: 'object' } },
          mitigation_plan: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      requires_user_approval: true,
    },
    {
      name: 'risk_escalation_alert',
      phase: PhaseType.BUILD,
      description: 'Produce escalation alert for high-risk execution patterns.',
      input_schema: { type: 'object', properties: { threshold: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          alert_level: { type: 'string' },
          escalations: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      requires_user_approval: true,
    },
    {
      name: 'final_delivery_readiness_check',
      phase: PhaseType.BUILD,
      description: 'Assess final delivery readiness before closure approval.',
      input_schema: { type: 'object', properties: { strictness: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          readiness_score: { type: 'number' },
          blocking_items: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      requires_user_approval: true,
    },
    {
      name: 'incident_pattern_detection',
      phase: PhaseType.SUPPORT,
      description: 'Detect recurring incident patterns in support activity.',
      input_schema: { type: 'object', properties: { period: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          patterns: { type: 'array', items: { type: 'string' } },
          hotspots: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'openclaw'],
      requires_user_approval: true,
    },
    {
      name: 'root_cause_draft',
      phase: PhaseType.SUPPORT,
      description: 'Draft root cause analysis summary and remediation actions.',
      input_schema: { type: 'object', properties: { incident_id: { type: 'string' } } },
      output_schema: {
        type: 'object',
        properties: {
          root_cause: { type: 'string' },
          corrective_actions: { type: 'array', items: { type: 'string' } },
        },
      },
      allowed_tools: ['openai', 'external_api', 'openclaw'],
      requires_user_approval: true,
    },
  ];

  for (const skill of skills) {
    await prisma.skill.upsert({
      where: { name: skill.name },
      create: skill,
      update: skill,
    });
  }
}

async function ensureDefaultAiProfile() {
  const profile = await prisma.aiProfile.upsert({
    where: { name: 'DUS Balanced Governance' },
    create: {
      name: 'DUS Balanced Governance',
      description: 'Default governance-aware profile with balanced risk posture.',
      tone: 'Professional, executive, and actionable',
      decision_style: AiDecisionStyle.BALANCED,
      risk_tolerance: 45,
      verbosity: AiVerbosity.STANDARD,
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      system_prompt_template:
        'You are DUS OS assistant. Prioritize governance compliance and explicit phase gate clarity.',
      active: true,
    },
    update: {
      description: 'Default governance-aware profile with balanced risk posture.',
      tone: 'Professional, executive, and actionable',
      decision_style: AiDecisionStyle.BALANCED,
      risk_tolerance: 45,
      verbosity: AiVerbosity.STANDARD,
      allowed_tools: ['openai', 'external_api', 'vscode_api', 'openclaw'],
      system_prompt_template:
        'You are DUS OS assistant. Prioritize governance compliance and explicit phase gate clarity.',
      active: true,
    },
  });

  await prisma.aiProfile.updateMany({
    where: { id: { not: profile.id } },
    data: { active: false },
  });

  await prisma.aiProfileChangeLog.create({
    data: {
      ai_profile_id: profile.id,
      action: 'SEEDED_AND_ACTIVATED',
      payload: { source: 'seed' },
    },
  });
}

async function main() {
  const [userCount, projectCount] = await Promise.all([
    prisma.user.count(),
    prisma.project.count(),
  ]);
  if (userCount > 0 || projectCount > 0) {
    console.log('Seed skipped: database is not empty.');
    return;
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required when seeding an empty database.',
    );
  }

  const admin = await ensureAdminUser(adminEmail, adminPassword);
  await ensureDemoProject(admin.user_id);
  await ensureSkills();
  await ensureDefaultAiProfile();
  console.log('Seed completed: admin user and FSDE Engine v1 demo project are ready.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
