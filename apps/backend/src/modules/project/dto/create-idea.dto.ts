import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateIdeaDto {
  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsOptional()
  sources?: unknown;
}
