import { PhaseType } from '@prisma/client';
import { IsArray, IsBoolean, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';

export class PhaseAiAssistDto {
  @IsEnum(PhaseType)
  phase!: PhaseType;

  @IsString()
  @MinLength(3)
  prompt!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  approved_tools?: string[];

  @IsBoolean()
  user_approval!: boolean;
}

