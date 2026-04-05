import { IsIn, IsNumber, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { TRANSACTION_TYPES, TransactionType } from '../accounts.constants';

export class CreateTransactionDto {
  @IsIn(Object.keys(TRANSACTION_TYPES))
  type: TransactionType;

  @IsNumber({ maxDecimalPlaces: 8 })
  @IsPositive()
  amount: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
