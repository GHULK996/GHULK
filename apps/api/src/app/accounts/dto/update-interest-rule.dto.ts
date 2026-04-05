import { IsNumber, IsOptional, IsBoolean, Min, Max } from 'class-validator';

export class UpdateInterestRuleDto {
  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Max(100)
  monthlyRate?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
