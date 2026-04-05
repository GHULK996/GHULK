import { TransferRequest, TransferRequestStatus, TransferType } from '../entities/transfer-request.entity';
import { CryptoToken } from '../accounts.constants';

export class TransferRequestResponseDto {
  id: string;
  type: TransferType;
  accountId: string;
  accountName: string;
  accountCurrency: string;
  cryptoToken: CryptoToken | null;
  userId: string;
  userFirstName: string;
  userLastName: string;
  amount: number;
  description: string;
  beneficiaryName: string | null;
  iban: string | null;
  bic: string | null;
  bankName: string | null;
  walletAddress: string | null;
  toAccountId: string | null;
  toAccountName: string | null;
  status: TransferRequestStatus;
  rejectionReason: string | null;
  requestedAt: Date;
  reviewedAt: Date | null;
  reviewedById: string | null;

  static fromEntity(r: TransferRequest): TransferRequestResponseDto {
    const dto = new TransferRequestResponseDto();
    dto.id = r.id;
    dto.type = r.type;
    dto.accountId = r.accountId;
    dto.accountName = r.account?.name ?? '';
    dto.accountCurrency = r.account?.currency ?? '';
    dto.cryptoToken = r.account?.cryptoToken ?? null;
    dto.userId = r.userId;
    dto.userFirstName = r.user?.firstName ?? '';
    dto.userLastName = r.user?.lastName ?? '';
    dto.amount = parseFloat(r.amount);
    dto.description = r.description;
    dto.beneficiaryName = r.beneficiaryName;
    dto.iban = r.iban;
    dto.bic = r.bic;
    dto.bankName = r.bankName;
    dto.walletAddress = r.walletAddress;
    dto.toAccountId = r.toAccountId;
    dto.toAccountName = r.toAccount?.name ?? null;
    dto.status = r.status;
    dto.rejectionReason = r.rejectionReason;
    dto.requestedAt = r.requestedAt;
    dto.reviewedAt = r.reviewedAt;
    dto.reviewedById = r.reviewedById;
    return dto;
  }
}
