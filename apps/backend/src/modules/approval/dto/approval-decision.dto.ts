import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class ApprovalDecisionDto {
  @IsUUID()
  decided_by!: string;

  @IsOptional()
  @IsString()
  decision_comment?: string;
}

export class RejectApprovalDto extends ApprovalDecisionDto {
  @IsString()
  @IsNotEmpty()
  override decision_comment!: string;
}
