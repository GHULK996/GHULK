// ─── Editable option lists ────────────────────────────────────────────────────
// Add, remove, or rename entries here. The labels drive dropdown options.

export const ACCOUNT_TYPE_OPTIONS: { label: string; value: AccountType }[] = [
  { label: 'Checking Account', value: 'CHECKING' },
  { label: 'Savings Account',  value: 'SAVINGS' },
  { label: 'Escrow Account',   value: 'ESCROW' },
  { label: 'Crypto Account',   value: 'CRYPTO' },
];

export const CURRENCY_OPTIONS: { label: string; value: Currency }[] = [
  { label: 'US Dollar (USD)',       value: 'USD' },
  { label: 'Euro (EUR)',            value: 'EUR' },
  { label: 'Australian Dollar (AUD)', value: 'AUD' },
];

export const CRYPTO_TOKEN_OPTIONS: { label: string; value: CryptoToken }[] = [
  { label: 'Bitcoin (BTC)',  value: 'BTC' },
  { label: 'Ethereum (ETH)', value: 'ETH' },
  { label: 'Solana (SOL)',   value: 'SOL' },
  { label: 'Ripple (XRP)',   value: 'XRP' },
  { label: 'Tether (USDT)',  value: 'USDT' },
];

export const TRANSACTION_TYPE_OPTIONS: { label: string; value: TransactionType }[] = [
  { label: 'Deposit',   value: 'DEPOSIT' },
  { label: 'Withdrawal', value: 'WITHDRAWAL' },
  { label: 'Transfer',  value: 'TRANSFER' },
];

// CoinGecko asset IDs for supported tokens
export const CRYPTO_TOKEN_COINGECKO_IDS: Record<CryptoToken, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  SOL: 'solana',
  XRP: 'ripple',
  USDT: 'tether',
};

// ─── Union types ──────────────────────────────────────────────────────────────

export type AccountType = 'CHECKING' | 'SAVINGS' | 'ESCROW' | 'CRYPTO';
export type Currency = 'USD' | 'EUR' | 'AUD';
export type CryptoToken = 'BTC' | 'ETH' | 'SOL' | 'XRP' | 'USDT';
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER';

// ─── Entities ─────────────────────────────────────────────────────────────────

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: Currency;
  cryptoToken: CryptoToken | null;
  balance: number;
  isActive: boolean;
  isPriority: boolean;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  transactions?: Transaction[];
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string | null;
  balanceAfter: number;
  accountId: string;
  accountCurrency: string;
  cryptoToken: CryptoToken | null;
  date: string;
}

export interface AccountSummary {
  totalBalance: number;
  activeAccountsCount: number;
  priorityAccount: Account | null;
}

// ─── Payloads ─────────────────────────────────────────────────────────────────

export interface CreateAccountPayload {
  name: string;
  type: AccountType;
  currency: Currency;
  cryptoToken?: CryptoToken;
}

export interface UpdateAccountPayload {
  name?: string;
  type?: AccountType;
  currency?: Currency;
  isActive?: boolean;
}

export interface CreateTransactionPayload {
  type: TransactionType;
  amount: number;
  description?: string;
}

// ─── Top-Up Requests ──────────────────────────────────────────────────────────

export type TopUpRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface TopUpRequest {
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
  requestedAt: string;
  reviewedAt: string | null;
  reviewedById: string | null;
}

export interface CreateTopUpRequestPayload {
  amount: number;
  note?: string;
}

// ─── Transfer Requests ───────────────────────────────────────────────────────

export type TransferType = 'EXTERNAL_BANK' | 'EXTERNAL_CRYPTO' | 'INTERNAL';
export type TransferRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface TransferRequest {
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
  requestedAt: string;
  reviewedAt: string | null;
  reviewedById: string | null;
}

export interface CreateTransferRequestPayload {
  type: TransferType;
  amount: number;
  description: string;
  beneficiaryName?: string;
  iban?: string;
  bic?: string;
  bankName?: string;
  walletAddress?: string;
  toAccountId?: string;
}

// ─── Investments ─────────────────────────────────────────────────────────────

export type InvestmentStatus = 'OFFERED' | 'ACTIVE' | 'COMPLETED' | 'DECLINED' | 'CANCELLED';

export interface Investment {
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
  offeredAt: string;
  acceptedAt: string | null;
  maturityDate: string | null;
  completedAt: string | null;
  createdById: string | null;
}

export interface CreateInvestmentPayload {
  amount: number;
  periodDays: number;
  roiPercentage: number;
  title?: string;
  description?: string;
}

// ─── Interest Rules ─────────────────────────────────────────────────────────

export interface InterestRule {
  id: string;
  userId: string;
  accountId: string;
  accountName: string;
  accountType: string;
  currency: string;
  monthlyRate: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInterestRulePayload {
  accountId: string;
  monthlyRate: number;
  isActive?: boolean;
}

export interface UpdateInterestRulePayload {
  monthlyRate?: number;
  isActive?: boolean;
}

export interface AccountInterestInfo {
  accountId: string;
  accountName: string;
  accountType: string;
  currency: string;
  balance: number;
  monthlyRate: number;
  estimatedMonthlyEarnings: number;
  dailyEarnings: number;
  accumulatedEarnings: number;
  daysSinceLastPayout: number;
  daysInCurrentCycle: number;
  progressPercent: number;
  nextPayoutDate: string;
  lastPayoutDate: string | null;
}

// ─── Pagination ──────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
