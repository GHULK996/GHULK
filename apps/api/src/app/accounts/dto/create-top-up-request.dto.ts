import {
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateTopUpRequestDto {
  @IsNumber({ maxDecimalPlaces: 8 })
  @IsPositive()
  amount: number;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  note?: string;
}
