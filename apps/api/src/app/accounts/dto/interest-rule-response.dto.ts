import { InterestRule } from '../entities/interest-rule.entity';

export class InterestRuleResponseDto {
  id: string;
  userId: string;
  accountId: string;
  accountName: string;
  accountType: string;
  currency: string;
  monthlyRate: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(r: InterestRule): InterestRuleResponseDto {
    const dto = new InterestRuleResponseDto();
    dto.id = r.id;
    dto.userId = r.userId;
    dto.accountId = r.accountId;
    dto.accountName = r.account?.name ?? '';
    dto.accountType = r.account?.type ?? '';
    dto.currency = r.account?.currency ?? '';
    dto.monthlyRate = parseFloat(r.monthlyRate);
    dto.isActive = r.isActive;
    dto.createdAt = r.createdAt;
    dto.updatedAt = r.updatedAt;
    return dto;
  }
}
