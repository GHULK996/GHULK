import { Investment, InvestmentStatus } from '../entities/investment.entity';

export class InvestmentResponseDto {
  id: string;
  userId: string;
  userFirstName: string;
  userLastName: string;
  sourceAccountId: string | null;
  sourceAccountName: string | null;
  sourceAccountCurrency: string | null;
  amount: number;
  periodDays: number;
  roiPercentage: number;
  expectedReturn: number;
  title: string | null;
  description: string | null;
  status: InvestmentStatus;
  offeredAt: Date;
  acceptedAt: Date | null;
  maturityDate: Date | null;
  completedAt: Date | null;
  createdById: string | null;

  static fromEntity(inv: Investment): InvestmentResponseDto {
    const dto = new InvestmentResponseDto();
    dto.id = inv.id;
    dto.userId = inv.userId;
    dto.userFirstName = inv.user?.firstName ?? '';
    dto.userLastName = inv.user?.lastName ?? '';
    dto.sourceAccountId = inv.sourceAccountId;
    dto.sourceAccountName = inv.sourceAccount?.name ?? null;
    dto.sourceAccountCurrency = inv.sourceAccount?.currency ?? null;
    dto.amount = parseFloat(inv.amount);
    dto.periodDays = inv.periodDays;
    dto.roiPercentage = parseFloat(inv.roiPercentage);
    dto.expectedReturn = parseFloat(inv.expectedReturn);
    dto.title = inv.title;
    dto.description = inv.description;
    dto.status = inv.status;
    dto.offeredAt = inv.offeredAt;
    dto.acceptedAt = inv.acceptedAt;
    dto.maturityDate = inv.maturityDate;
    dto.completedAt = inv.completedAt;
    dto.createdById = inv.createdById;
    return dto;
  }
}
