import { Transform } from 'class-transformer';
import { IsDateString, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class UpdateProjectPlanningDto {
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsNumber()
  @Min(1)
  expected_duration_value?: number;

  @IsOptional()
  @IsString()
  @IsIn(['days', 'weeks', 'DAYS', 'WEEKS'])
  expected_duration_unit?: string;

  @IsOptional()
  @IsDateString()
  phase_start_date?: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsNumber()
  @Min(0)
  estimated_budget_amount?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  estimated_budget_currency?: string;
}
