import { AccountResponseDto } from './account-response.dto';

export class AccountSummaryDto {
  totalBalance: number;
  activeAccountsCount: number;
  priorityAccount: AccountResponseDto | null;
}
