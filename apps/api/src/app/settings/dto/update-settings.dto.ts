import { IsNumber, IsOptional, IsString, IsPositive, MaxLength } from 'class-validator';

export class UpdateSettingsDto {
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  topUpMinAmount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  cryptoWalletAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  bankIban?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  bankBic?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  bankBeneficiaryName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  bankReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  bankName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bankAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  clientAddress?: string;
}
