import { TopUpRequest, TopUpRequestStatus } from '../entities/top-up-request.entity';
import { CryptoToken } from '../accounts.constants';

export class TopUpRequestResponseDto {
  id: string;
  accountId: string;
  accountName: string;
  accountCurrency: string;
  cryptoToken: CryptoToken | null;
  userId: string;
  userFirstName: string;
  userLastName: string;
  amount: number;
  note: string | null;
  status: TopUpRequestStatus;
  requestedAt: Date;
  reviewedAt: Date | null;
  reviewedById: string | null;

  static fromEntity(r: TopUpRequest): TopUpRequestResponseDto {
    const dto = new TopUpRequestResponseDto();
    dto.id = r.id;
    dto.accountId = r.accountId;
    dto.accountName = r.account?.name ?? '';
    dto.accountCurrency = r.account?.currency ?? '';
    dto.cryptoToken = r.account?.cryptoToken ?? null;
    dto.userId = r.userId;
    dto.userFirstName = r.user?.firstName ?? '';
    dto.userLastName = r.user?.lastName ?? '';
    dto.amount = parseFloat(r.amount);
    dto.note = r.note;
    dto.status = r.status;
    dto.requestedAt = r.requestedAt;
    dto.reviewedAt = r.reviewedAt;
    dto.reviewedById = r.reviewedById;
    return dto;
  }
}
