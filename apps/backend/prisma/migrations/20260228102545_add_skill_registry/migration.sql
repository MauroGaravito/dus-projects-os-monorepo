-- CreateTable
CREATE TABLE "Skill" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phase" "PhaseType" NOT NULL,
    "description" TEXT NOT NULL,
    "input_schema" JSONB NOT NULL,
    "output_schema" JSONB NOT NULL,
    "allowed_tools" TEXT[],
    "requires_user_approval" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillInvocationAudit" (
    "id" TEXT NOT NULL,
    "skill_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "phase" "PhaseType" NOT NULL,
    "inputs" JSONB,
    "tools" TEXT[],
    "user_id" TEXT,
    "user_approved" BOOLEAN NOT NULL,
    "status" TEXT NOT NULL,
    "request_payload" JSONB,
    "response_payload" JSONB,
    "error_message" TEXT,
    "duration_ms" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillInvocationAudit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Skill_name_key" ON "Skill"("name");

-- CreateIndex
CREATE INDEX "Skill_phase_idx" ON "Skill"("phase");

-- CreateIndex
CREATE INDEX "SkillInvocationAudit_project_id_phase_created_at_idx" ON "SkillInvocationAudit"("project_id", "phase", "created_at");

-- CreateIndex
CREATE INDEX "SkillInvocationAudit_skill_id_created_at_idx" ON "SkillInvocationAudit"("skill_id", "created_at");

-- AddForeignKey
ALTER TABLE "SkillInvocationAudit" ADD CONSTRAINT "SkillInvocationAudit_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillInvocationAudit" ADD CONSTRAINT "SkillInvocationAudit_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;
