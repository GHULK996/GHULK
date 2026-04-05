// ─── Account Types ────────────────────────────────────────────────────────────
// Add, remove, or rename entries here. The rest of the codebase derives its
// types and validation lists from these objects automatically.
export const ACCOUNT_TYPES = {
  CHECKING: 'Checking Account',
  SAVINGS: 'Savings Account',
  ESCROW: 'Escrow Account',
  CRYPTO: 'Crypto Account',
} as const;

// ─── Currencies ───────────────────────────────────────────────────────────────
export const CURRENCIES = {
  USD: 'US Dollar',
  EUR: 'Euro',
  AUD: 'Australian Dollar',
} as const;

// ─── Transaction Types ────────────────────────────────────────────────────────
export const TRANSACTION_TYPES = {
  DEPOSIT: 'Deposit',
  WITHDRAWAL: 'Withdrawal',
  TRANSFER: 'Transfer',
} as const;

// ─── Crypto Tokens ────────────────────────────────────────────────────────
export const CRYPTO_TOKENS = {
  BTC: 'Bitcoin',
  ETH: 'Ethereum',
  SOL: 'Solana',
  XRP: 'Ripple',
  USDT: 'Tether',
} as const;

// ─── Derived types ────────────────────────────────────────────────────────
export type AccountType = keyof typeof ACCOUNT_TYPES;
export type Currency = keyof typeof CURRENCIES;
export type TransactionType = keyof typeof TRANSACTION_TYPES;
export type CryptoToken = keyof typeof CRYPTO_TOKENS;
