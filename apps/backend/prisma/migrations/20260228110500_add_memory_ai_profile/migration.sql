-- CreateEnum
CREATE TYPE "MemoryType" AS ENUM ('STRATEGIC', 'OPERATIONAL', 'CONVERSATIONAL');

-- CreateEnum
CREATE TYPE "AiDecisionStyle" AS ENUM ('CONSERVATIVE', 'BALANCED', 'AGGRESSIVE');

-- CreateEnum
CREATE TYPE "AiVerbosity" AS ENUM ('SHORT', 'STANDARD', 'DETAILED');

-- CreateTable
CREATE TABLE "ProjectMemory" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "phase" "PhaseType" NOT NULL,
    "memory_type" "MemoryType" NOT NULL,
    "content" JSONB NOT NULL,
    "summary" TEXT NOT NULL,
    "embedding_vector" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectMemory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiProfile" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "tone" TEXT NOT NULL,
    "decision_style" "AiDecisionStyle" NOT NULL,
    "risk_tolerance" INTEGER NOT NULL,
    "verbosity" "AiVerbosity" NOT NULL,
    "allowed_tools" TEXT[],
    "system_prompt_template" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillExecutionMemoryLink" (
    "id" TEXT NOT NULL,
    "skill_invocation_id" TEXT NOT NULL,
    "memory_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillExecutionMemoryLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiProfileChangeLog" (
    "id" TEXT NOT NULL,
    "ai_profile_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "changed_by" TEXT,
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiProfileChangeLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProjectMemory_project_id_phase_memory_type_created_at_idx" ON "ProjectMemory"("project_id", "phase", "memory_type", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "AiProfile_name_key" ON "AiProfile"("name");

-- CreateIndex
CREATE INDEX "SkillExecutionMemoryLink_memory_id_idx" ON "SkillExecutionMemoryLink"("memory_id");

-- CreateIndex
CREATE UNIQUE INDEX "SkillExecutionMemoryLink_skill_invocation_id_memory_id_key" ON "SkillExecutionMemoryLink"("skill_invocation_id", "memory_id");

-- CreateIndex
CREATE INDEX "AiProfileChangeLog_ai_profile_id_created_at_idx" ON "AiProfileChangeLog"("ai_profile_id", "created_at");

-- AddForeignKey
ALTER TABLE "ProjectMemory" ADD CONSTRAINT "ProjectMemory_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "Project"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillExecutionMemoryLink" ADD CONSTRAINT "SkillExecutionMemoryLink_skill_invocation_id_fkey" FOREIGN KEY ("skill_invocation_id") REFERENCES "SkillInvocationAudit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillExecutionMemoryLink" ADD CONSTRAINT "SkillExecutionMemoryLink_memory_id_fkey" FOREIGN KEY ("memory_id") REFERENCES "ProjectMemory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiProfileChangeLog" ADD CONSTRAINT "AiProfileChangeLog_ai_profile_id_fkey" FOREIGN KEY ("ai_profile_id") REFERENCES "AiProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
