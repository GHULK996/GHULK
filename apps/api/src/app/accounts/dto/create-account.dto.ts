import { IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { ACCOUNT_TYPES, CURRENCIES, CRYPTO_TOKENS, AccountType, Currency, CryptoToken } from '../accounts.constants';

export class CreateAccountDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsIn(Object.keys(ACCOUNT_TYPES))
  type: AccountType;

  @IsIn(Object.keys(CURRENCIES))
  currency: Currency;

  @ValidateIf((o) => o.type === 'CRYPTO')
  @IsIn(Object.keys(CRYPTO_TOKENS))
  cryptoToken?: CryptoToken;
}
