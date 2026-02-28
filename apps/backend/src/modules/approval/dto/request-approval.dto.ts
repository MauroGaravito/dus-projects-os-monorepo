import { IsNotEmpty, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';

export class RequestApprovalDto {
  @IsString()
  @IsNotEmpty()
  request_summary!: string;

  @IsObject()
  snapshot_data!: Record<string, unknown>;

  @IsOptional()
  @IsUUID()
  requested_by?: string;
}
