import { IsNumber, Min } from 'class-validator';

export class SetBalanceDto {
  @IsNumber({ maxDecimalPlaces: 8 })
  @Min(0)
  balance: number;
}
