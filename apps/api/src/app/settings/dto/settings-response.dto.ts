import { PlatformSettings } from '../entities/platform-settings.entity';

export class SettingsResponseDto {
  topUpMinAmount: number;
  cryptoWalletAddress: string | null;
  bankIban: string | null;
  bankBic: string | null;
  bankBeneficiaryName: string | null;
  bankReference: string | null;
  bankName: string | null;
  bankAddress: string | null;
  clientAddress: string | null;

  static fromEntity(e: PlatformSettings): SettingsResponseDto {
    const dto = new SettingsResponseDto();
    dto.topUpMinAmount = parseFloat(e.topUpMinAmount) || 1000;
    dto.cryptoWalletAddress = e.cryptoWalletAddress;
    dto.bankIban = e.bankIban;
    dto.bankBic = e.bankBic;
    dto.bankBeneficiaryName = e.bankBeneficiaryName;
    dto.bankReference = e.bankReference;
    dto.bankName = e.bankName;
    dto.bankAddress = e.bankAddress;
    dto.clientAddress = e.clientAddress;
    return dto;
  }
}
