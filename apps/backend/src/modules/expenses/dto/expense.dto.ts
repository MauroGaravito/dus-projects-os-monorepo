import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsPositive, IsString, IsUUID, Min } from 'class-validator';

export class CreateExpenseDto {
  @IsUUID()
  project_id!: string;

  @IsOptional()
  @IsUUID()
  phase_id?: string;

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  amount!: number;

  @IsString()
  category!: string;

  @IsString()
  description!: string;
}

export class UpdateExpenseDto {
  @IsOptional()
  @IsUUID()
  phase_id?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.000001)
  amount?: number;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class RejectExpenseDto {
  @IsString()
  reason!: string;
}
