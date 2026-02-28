import { IsOptional, IsString } from 'class-validator';

export class CompletePhaseDto {
  @IsOptional()
  @IsString()
  completion_notes?: string;
}

export class PhaseReasonDto {
  @IsString()
  reason!: string;
}

export class UpdatePhaseFieldsDto {
  @IsOptional()
  @IsString()
  problem_statement?: string;

  @IsOptional()
  @IsString()
  initial_idea?: string;

  @IsOptional()
  @IsString()
  early_risks?: string;

  @IsOptional()
  @IsString()
  scope_definition?: string;

  @IsOptional()
  @IsString()
  in_scope?: string;

  @IsOptional()
  @IsString()
  out_of_scope?: string;

  @IsOptional()
  @IsString()
  acceptance_criteria?: string;

  @IsOptional()
  @IsString()
  pmv_deliverables?: string;

  @IsOptional()
  @IsString()
  approved_scope?: string;

  @IsOptional()
  @IsString()
  implementation_notes?: string;

  @IsOptional()
  @IsString()
  change_log?: string;
}
