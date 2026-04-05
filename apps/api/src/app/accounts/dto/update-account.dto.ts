import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ACCOUNT_TYPES, CURRENCIES, AccountType, Currency } from '../accounts.constants';

export class UpdateAccountDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsIn(Object.keys(ACCOUNT_TYPES))
  type?: AccountType;

  @IsOptional()
  @IsIn(Object.keys(CURRENCIES))
  currency?: Currency;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // cryptoToken is set at creation and cannot be changed
}
