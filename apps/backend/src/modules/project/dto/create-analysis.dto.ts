import { AnalysisDecision, ConfidenceLevel } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAnalysisDto {
  @IsString()
  @IsNotEmpty()
  requirements_summary!: string;

  @IsString()
  @IsNotEmpty()
  technical_analysis!: string;

  @IsString()
  @IsNotEmpty()
  risk_assessment!: string;

  @IsString()
  @IsNotEmpty()
  cost_time_estimates!: string;

  @IsOptional()
  @IsEnum(AnalysisDecision)
  decision?: AnalysisDecision;

  @IsOptional()
  @IsString()
  decision_summary?: string;

  @IsOptional()
  @IsEnum(ConfidenceLevel)
  confidence_level?: ConfidenceLevel;
}
