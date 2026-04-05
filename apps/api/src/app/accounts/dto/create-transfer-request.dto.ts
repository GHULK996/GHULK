import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreateTransferRequestDto {
  @IsEnum(['EXTERNAL_BANK', 'EXTERNAL_CRYPTO', 'INTERNAL'])
  type: 'EXTERNAL_BANK' | 'EXTERNAL_CRYPTO' | 'INTERNAL';

  @IsNumber({ maxDecimalPlaces: 8 })
  @IsPositive()
  amount: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  description: string;

  // ─── External Bank fields ───────────────────────────────────────────────────
  @ValidateIf((o) => o.type === 'EXTERNAL_BANK')
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  beneficiaryName?: string;

  @ValidateIf((o) => o.type === 'EXTERNAL_BANK')
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  iban?: string;

  @ValidateIf((o) => o.type === 'EXTERNAL_BANK')
  @IsString()
  @IsOptional()
  @MaxLength(20)
  bic?: string;

  @ValidateIf((o) => o.type === 'EXTERNAL_BANK')
  @IsString()
  @IsOptional()
  @MaxLength(200)
  bankName?: string;

  // ─── External Crypto fields ─────────────────────────────────────────────────
  @ValidateIf((o) => o.type === 'EXTERNAL_CRYPTO')
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  walletAddress?: string;

  // ─── Internal Transfer fields ───────────────────────────────────────────────
  @ValidateIf((o) => o.type === 'INTERNAL')
  @IsString()
  @IsNotEmpty()
  toAccountId?: string;
}
