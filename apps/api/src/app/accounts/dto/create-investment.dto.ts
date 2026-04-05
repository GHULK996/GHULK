import { IsNumber, IsOptional, IsString, Min, MinLength, Max } from 'class-validator';

export class CreateInvestmentDto {
  @IsNumber()
  @Min(1)
  amount: number;

  @IsNumber()
  @Min(1)
  @Max(3650)
  periodDays: number;

  @IsNumber()
  @Min(0.01)
  @Max(100)
  roiPercentage: number;

  @IsOptional()
  @IsString()
  @MinLength(1)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
