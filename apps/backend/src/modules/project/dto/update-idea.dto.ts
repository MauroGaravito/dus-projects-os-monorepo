import { IsOptional, IsString } from 'class-validator';

export class UpdateIdeaDto {
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  sources?: unknown;
}
