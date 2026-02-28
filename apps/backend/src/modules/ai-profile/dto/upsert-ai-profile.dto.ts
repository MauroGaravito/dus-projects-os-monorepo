import { AiDecisionStyle, AiVerbosity } from '@prisma/client';
import { IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class UpsertAiProfileDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  description!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  tone!: string;

  @IsEnum(AiDecisionStyle)
  decision_style!: AiDecisionStyle;

  @IsInt()
  @Min(0)
  @Max(100)
  risk_tolerance!: number;

  @IsEnum(AiVerbosity)
  verbosity!: AiVerbosity;

  @IsArray()
  @IsString({ each: true })
  allowed_tools!: string[];

  @IsString()
  @MinLength(10)
  system_prompt_template!: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
