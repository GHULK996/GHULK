export interface PlatformSettings {
  topUpMinAmount: number;
  cryptoWalletAddress: string | null;
  bankIban: string | null;
  bankBic: string | null;
  bankBeneficiaryName: string | null;
  bankReference: string | null;
  bankName: string | null;
  bankAddress: string | null;
  clientAddress: string | null;
}

export interface UpdateSettingsPayload {
  topUpMinAmount?: number;
  cryptoWalletAddress?: string;
  bankIban?: string;
  bankBic?: string;
  bankBeneficiaryName?: string;
  bankReference?: string;
  bankName?: string;
  bankAddress?: string;
  clientAddress?: string;
}
