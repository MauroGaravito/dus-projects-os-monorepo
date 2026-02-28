import { ApprovalType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateApprovalDto {
  @IsUUID()
  project_id!: string;

  @IsUUID()
  phase_id!: string;

  @IsEnum(ApprovalType)
  approval_type!: ApprovalType;

  @IsOptional()
  @IsUUID()
  requested_by?: string;
}
