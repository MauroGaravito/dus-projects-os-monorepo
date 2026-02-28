import { IsOptional, IsString } from 'class-validator';

export class ProjectTransitionDto {
  @IsOptional()
  @IsString()
  reason?: string;
}
