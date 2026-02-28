import { MemoryType, PhaseType } from '@prisma/client';
import { IsEnum, IsObject, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateMemoryDto {
  @IsUUID()
  project_id!: string;

  @IsEnum(PhaseType)
  phase!: PhaseType;

  @IsEnum(MemoryType)
  memory_type!: MemoryType;

  @IsObject()
  content!: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  summary?: string;
}
