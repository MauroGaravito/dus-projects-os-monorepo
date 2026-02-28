import { IsOptional, IsString } from 'class-validator';

export class CancelApprovalDto {
  @IsOptional()
  @IsString()
  reason?: string;
}
