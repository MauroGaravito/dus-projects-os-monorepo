import { AnalysisDecision, ConfidenceLevel } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class UpdateAnalysisDto {
  @IsOptional()
  @IsString()
  requirements_summary?: string;

  @IsOptional()
  @IsString()
  technical_analysis?: string;

  @IsOptional()
  @IsString()
  risk_assessment?: string;

  @IsOptional()
  @IsString()
  cost_time_estimates?: string;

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
