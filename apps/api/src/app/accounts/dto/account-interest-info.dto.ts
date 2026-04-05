export class AccountInterestInfoDto {
  accountId: string;
  accountName: string;
  accountType: string;
  currency: string;
  balance: number;
  monthlyRate: number;             // e.g. 4.0 for 4%
  estimatedMonthlyEarnings: number; // balance * rate / 100
  dailyEarnings: number;            // monthly / 30
  accumulatedEarnings: number;      // daily * daysSinceLastPayout
  daysSinceLastPayout: number;
  daysInCurrentCycle: number;       // 30
  progressPercent: number;          // daysSinceLastPayout / 30 * 100
  nextPayoutDate: string;           // ISO date
  lastPayoutDate: string | null;    // ISO date or null
}
