import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsArray,
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  NotEquals
} from "class-validator";

export type AdminRange = "today" | "7d" | "30d" | "90d";

export class AdminRangeQueryDto {
  @ApiPropertyOptional({ enum: ["today", "7d", "30d", "90d"], default: "30d" })
  @IsOptional()
  @IsIn(["today", "7d", "30d", "90d"])
  range: AdminRange = "30d";

  @ApiPropertyOptional({ description: "UTC calendar date, YYYY-MM-DD" })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ description: "UTC calendar date, YYYY-MM-DD" })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class AdminListQueryDto extends AdminRangeQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 25, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 25;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  provider?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  model?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  q?: string;
}

export class WalletAdjustmentDto {
  @ApiProperty({ description: "Signed IDR amount; positive adds credit, negative removes it" })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-900_000_000_000)
  @Max(900_000_000_000)
  @NotEquals(0)
  amountIdr!: number;

  @ApiProperty({ description: "Required reason recorded in the ledger and audit log" })
  @IsString()
  @MinLength(8)
  @MaxLength(500)
  reason!: string;
}

export class AssignAdminRoleDto {
  @ApiProperty({ enum: ["SUPER_ADMIN", "ADMIN", "SUPPORT"] })
  @IsIn(["SUPER_ADMIN", "ADMIN", "SUPPORT"])
  roleName!: "SUPER_ADMIN" | "ADMIN" | "SUPPORT";
}

export class BulkPricingDto {
  @ApiProperty({ type: [String], minItems: 1, maxItems: 100 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsString({ each: true })
  modelIds!: string[];

  @ApiProperty({ minimum: 0, maximum: 1000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1000)
  markupPercent!: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1000)
  minimumMarginPercent?: number;
}
