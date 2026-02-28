import { IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsString()
  @IsNotEmpty()
  client_id!: string;

  @IsUUID()
  owner_id!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  estimated_budget_amount?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  estimated_budget_currency?: string;
}
