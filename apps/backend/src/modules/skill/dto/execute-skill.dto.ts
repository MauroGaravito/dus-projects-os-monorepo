import { PhaseType } from '@prisma/client';
import { IsArray, IsBoolean, IsEnum, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';

export class ExecuteSkillDto {
  @IsUUID()
  project_id!: string;

  @IsEnum(PhaseType)
  phase!: PhaseType;

  @IsOptional()
  @IsObject()
  inputs?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tools?: string[];

  @IsBoolean()
  user_approved!: boolean;
}
