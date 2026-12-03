import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested
} from "class-validator";

export class CreateProviderModelDto {
  @ApiProperty({
    description: "Confirm the current provider terms allow your intended customer-facing use"
  })
  @IsBoolean()
  commercialTermsReviewed!: boolean;

  @ApiProperty({ example: "gemini-flash" })
  @IsString()
  @Matches(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}$/)
  modelId!: string;

  @ApiProperty({ example: "gemini/gemini-2.5-flash" })
  @IsString()
  @MaxLength(220)
  @Matches(/^[a-zA-Z0-9._/-]+$/)
  providerModelId!: string;

  @ApiProperty({ example: "Gemini Flash" })
  @IsString()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  capabilities?: string[];

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  contextWindow?: number;

  @ApiProperty({ description: "Provider cost in IDR per 1 million input tokens" })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  providerInputCostPerMillion!: number;

  @ApiProperty({ description: "Provider cost in IDR per 1 million output tokens" })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  providerOutputCostPerMillion!: number;

  @ApiPropertyOptional({ enum: ["PERCENTAGE", "FIXED_MARKUP", "CUSTOM"], default: "PERCENTAGE" })
  @IsOptional()
  @IsIn(["PERCENTAGE", "FIXED_MARKUP", "CUSTOM"])
  pricingMode?: "PERCENTAGE" | "FIXED_MARKUP" | "CUSTOM";

  @ApiPropertyOptional({ minimum: 0, maximum: 1000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1000)
  markupPercent?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  fixedMarkupInputPerMillion?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  fixedMarkupOutputPerMillion?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  customInputPerMillion?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  customOutputPerMillion?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1000)
  minimumMarginPercent?: number;
}

export class UpdateProviderModelDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string | null;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  capabilities?: string[];

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  contextWindow?: number | null;

  @ApiPropertyOptional({ description: "Provider cost in IDR per 1 million input tokens" })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  providerInputCostPerMillion?: number;

  @ApiPropertyOptional({ description: "Provider cost in IDR per 1 million output tokens" })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  providerOutputCostPerMillion?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1000)
  markupPercent?: number;

  @ApiPropertyOptional({ enum: ["PERCENTAGE", "FIXED_MARKUP", "CUSTOM"] })
  @IsOptional()
  @IsIn(["PERCENTAGE", "FIXED_MARKUP", "CUSTOM"])
  pricingMode?: "PERCENTAGE" | "FIXED_MARKUP" | "CUSTOM";

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  fixedMarkupInputPerMillion?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  fixedMarkupOutputPerMillion?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  customInputPerMillion?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  @Max(900_000_000)
  customOutputPerMillion?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1000)
  minimumMarginPercent?: number;
}

export class ModelAvailabilityDto {
  @ApiProperty()
  @IsBoolean()
  isAvailable!: boolean;
}

export class ChatMessageDto {
  @ApiProperty({ enum: ["system", "user", "assistant"] })
  @IsIn(["system", "user", "assistant"])
  role!: "system" | "user" | "assistant";

  @ApiProperty({ maxLength: 32_000 })
  @IsString()
  @MaxLength(32_000)
  content!: string;
}

export class ChatCompletionDto {
  @ApiProperty({ example: "gemini-flash" })
  @IsString()
  @Matches(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}$/)
  model!: string;

  @ApiProperty({ type: [ChatMessageDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(64)
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages!: ChatMessageDto[];

  @ApiPropertyOptional({ minimum: 1, maximum: 4096 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4096)
  max_tokens?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;
}
