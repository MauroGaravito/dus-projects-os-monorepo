-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'OWNER', 'MEMBER');

-- CreateEnum
CREATE TYPE "AnalysisDecision" AS ENUM ('PROCEED_TO_MVP', 'HOLD', 'CANCEL');

-- CreateEnum
CREATE TYPE "ConfidenceLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "PhaseType" AS ENUM ('IDEA', 'ANALYSIS', 'PMV', 'BUILD', 'SUPPORT');

-- CreateEnum
CREATE TYPE "ProjectState" AS ENUM ('Draft', 'Active', 'On Hold', 'Cancelled', 'Closed');

-- CreateEnum
CREATE TYPE "PhaseStatus" AS ENUM ('Not Started', 'Active', 'Blocked', 'Completed');

-- CreateEnum
CREATE TYPE "TimeStatus" AS ENUM ('On track', 'Approaching limit', 'Exceeded');

-- CreateEnum
CREATE TYPE "DurationUnit" AS ENUM ('DAYS', 'WEEKS');

-- CreateEnum
CREATE TYPE "ApprovalType" AS ENUM ('GO_NO_GO', 'SCOPE_APPROVAL', 'BUDGET_APPROVAL', 'FINAL_DELIVERY_APPROVAL', 'CHANGE_REQUEST_APPROVAL');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('Draft', 'Requested', 'Approved', 'Rejected', 'Cancelled');

-- CreateEnum
CREATE TYPE "ApprovalDecision" AS ENUM ('Approved', 'Rejected');

-- CreateEnum
CREATE TYPE "MilestoneStatus" AS ENUM ('Pending', 'Blocked', 'Completed');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('CONTRACT', 'SPEC', 'DESIGN', 'REPORT', 'OTHER');

-- CreateEnum
CREATE TYPE "SupportEventType" AS ENUM ('NOTE', 'INCIDENT', 'DECISION', 'ACTION');

-- CreateEnum
CREATE TYPE "ExpenseBudgetStatus" AS ENUM ('On track', 'Approaching limit', 'Exceeded');

-- CreateEnum
CREATE TYPE "ExpenseState" AS ENUM ('Draft', 'Approved', 'Paid', 'Rejected');

-- CreateEnum
CREATE TYPE "SourceSystemType" AS ENUM ('internal', 'external');

-- CreateEnum
CREATE TYPE "SyncType" AS ENUM ('Manual', 'Automated');

-- CreateTable
CREATE TABLE "User" (
    "user_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "Project" (
    "project_id" TEXT NOT NULL,
    "project_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "phase" "PhaseType" NOT NULL,
    "state" "ProjectState" NOT NULL,
    "estimated_budget_amount" DECIMAL(65,30),
    "estimated_budget_currency" TEXT,
    "approved_budget_amount" DECIMAL(65,30),
    "approved_budget_currency" TEXT,
    "approved_budget_approved_at" TIMESTAMP(3),
    "approved_budget_approval_id" TEXT,
    "phase_start_date" TIMESTAMP(3),
    "expected_duration_value" INTEGER,
    "expected_duration_unit" "DurationUnit",
    "elapsed_time" INTEGER,
    "time_status" "TimeStatus",
    "is_standby" BOOLEAN NOT NULL DEFAULT false,
    "is_cancelled" BOOLEAN NOT NULL DEFAULT false,
    "is_closed" BOOLEAN NOT NULL DEFAULT false,
    "cancelled_reason" TEXT,
    "closed_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" TEXT,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("project_id")
);

-- CreateTable
CREATE TABLE "Analysis" (
    "analysis_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "requirements_summary" TEXT NOT NULL,
    "technical_analysis" TEXT NOT NULL,
    "risk_assessment" TEXT NOT NULL,
    "cost_time_estimates" TEXT NOT NULL,
    "decision" "AnalysisDecision",
    "decision_summary" TEXT,
    "confidence_level" "ConfidenceLevel",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Analysis_pkey" PRIMARY KEY ("analysis_id")
);

-- CreateTable
CREATE TABLE "Idea" (
    "idea_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sources" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Idea_pkey" PRIMARY KEY ("idea_id")
);

-- CreateTable
CREATE TABLE "Phase" (
    "phase_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "phase_type" "PhaseType" NOT NULL,
    "status" "PhaseStatus" NOT NULL,
    "phase_start_date" TIMESTAMP(3),
    "expected_duration_value" INTEGER,
    "expected_duration_unit" "DurationUnit",
    "elapsed_time" INTEGER,
    "time_status" "TimeStatus",
    "objectives" JSONB,
    "notes" TEXT,
    "decisions" JSONB,
    "assumptions" JSONB,
    "deliverables" JSONB,
    "problem_statement" TEXT,
    "initial_idea" TEXT,
    "early_risks" TEXT,
    "go_no_go_notes" TEXT,
    "requirements_summary" TEXT,
    "technical_analysis" TEXT,
    "risk_assessment" TEXT,
    "cost_time_estimates" TEXT,
    "scope_definition" TEXT,
    "in_scope" TEXT,
    "out_of_scope" TEXT,
    "acceptance_criteria" TEXT,
    "pmv_deliverables" TEXT,
    "approved_scope" TEXT,
    "implementation_notes" TEXT,
    "change_log" TEXT,
    "support_scope" TEXT,
    "support_notes" TEXT,
    "closure_criteria" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" TEXT,

    CONSTRAINT "Phase_pkey" PRIMARY KEY ("phase_id")
);

-- CreateTable
CREATE TABLE "Approval" (
    "approval_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "phase_id" TEXT NOT NULL,
    "approval_type" "ApprovalType" NOT NULL,
    "status" "ApprovalStatus" NOT NULL,
    "requested_by" TEXT,
    "requested_at" TIMESTAMP(3),
    "request_summary" TEXT,
    "request_notes" TEXT,
    "snapshot_data" JSONB,
    "decided_by" TEXT,
    "decided_at" TIMESTAMP(3),
    "decision" "ApprovalDecision",
    "decision_comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Approval_pkey" PRIMARY KEY ("approval_id")
);

-- CreateTable
CREATE TABLE "Milestone" (
    "milestone_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "phase_id" TEXT NOT NULL,
    "phase_type" "PhaseType" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "MilestoneStatus" NOT NULL,
    "target_date" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "notes" TEXT,
    "blocked_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" TEXT,

    CONSTRAINT "Milestone_pkey" PRIMARY KEY ("milestone_id")
);

-- CreateTable
CREATE TABLE "Document" (
    "document_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "DocumentType" NOT NULL,
    "description" TEXT,
    "external_url" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("document_id")
);

-- CreateTable
CREATE TABLE "SupportEvent" (
    "support_event_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "type" "SupportEventType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportEvent_pkey" PRIMARY KEY ("support_event_id")
);

-- CreateTable
CREATE TABLE "Expenses" (
    "expenses_ref_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "approved_budget_amount" DECIMAL(65,30),
    "approved_budget_currency" TEXT,
    "total_spent_amount" DECIMAL(65,30),
    "total_spent_currency" TEXT,
    "remaining_budget_amount" DECIMAL(65,30),
    "remaining_budget_currency" TEXT,
    "budget_status" "ExpenseBudgetStatus",
    "by_category" JSONB,
    "by_period" JSONB,
    "source_system_name" TEXT,
    "source_system_type" "SourceSystemType",
    "reference_key" TEXT,
    "sync_type" "SyncType",
    "last_sync_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" TEXT,

    CONSTRAINT "Expenses_pkey" PRIMARY KEY ("expenses_ref_id")
);

-- CreateTable
CREATE TABLE "Expense" (
    "expense_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "phase_id" TEXT,
    "amount" DECIMAL(65,30) NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "state" "ExpenseState" NOT NULL,
    "rejection_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("expense_id")
);

-- CreateTable
CREATE TABLE "TimeEntry" (
    "time_entry_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "phase" "PhaseType" NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" TEXT NOT NULL,

    CONSTRAINT "TimeEntry_pkey" PRIMARY KEY ("time_entry_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Project_project_code_key" ON "Project"("project_code");

-- CreateIndex
CREATE UNIQUE INDEX "Project_approved_budget_approval_id_key" ON "Project"("approved_budget_approval_id");

-- CreateIndex
CREATE UNIQUE INDEX "Analysis_project_id_key" ON "Analysis"("project_id");

-- CreateIndex
CREATE UNIQUE INDEX "Idea_project_id_key" ON "Idea"("project_id");

-- CreateIndex
CREATE UNIQUE INDEX "Phase_project_id_phase_type_key" ON "Phase"("project_id", "phase_type");

-- CreateIndex
CREATE UNIQUE INDEX "Expenses_project_id_key" ON "Expenses"("project_id");

-- CreateIndex
CREATE INDEX "TimeEntry_project_id_phase_idx" ON "TimeEntry"("project_id", "phase");

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_approved_budget_approval_id_fkey" FOREIGN KEY ("approved_budget_approval_id") REFERENCES "Approval"("approval_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "User"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Analysis" ADD CONSTRAINT "Analysis_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Idea" ADD CONSTRAINT "Idea_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Phase" ADD CONSTRAINT "Phase_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Approval" ADD CONSTRAINT "Approval_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Approval" ADD CONSTRAINT "Approval_phase_id_fkey" FOREIGN KEY ("phase_id") REFERENCES "Phase"("phase_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_phase_id_fkey" FOREIGN KEY ("phase_id") REFERENCES "Phase"("phase_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportEvent" ADD CONSTRAINT "SupportEvent_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportEvent" ADD CONSTRAINT "SupportEvent_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expenses" ADD CONSTRAINT "Expenses_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_phase_id_fkey" FOREIGN KEY ("phase_id") REFERENCES "Phase"("phase_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;
