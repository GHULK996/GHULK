import { IsNumber, IsOptional, IsBoolean, IsUUID, Min, Max } from 'class-validator';

export class CreateInterestRuleDto {
  @IsUUID()
  accountId: string;

  @IsNumber()
  @Min(0.01)
  @Max(100)
  monthlyRate: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
