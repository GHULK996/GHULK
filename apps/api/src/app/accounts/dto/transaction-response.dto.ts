import { Transaction } from '../entities/transaction.entity';
import { TransactionType, CryptoToken } from '../accounts.constants';

export class TransactionResponseDto {
  id: string;
  type: TransactionType;
  amount: number;
  description: string | null;
  balanceAfter: number;
  accountId: string;
  accountCurrency: string;
  cryptoToken: CryptoToken | null;
  date: Date;

  static fromEntity(tx: Transaction): TransactionResponseDto {
    const dto = new TransactionResponseDto();
    dto.id = tx.id;
    dto.type = tx.type;
    dto.amount = parseFloat(tx.amount);
    dto.description = tx.description;
    dto.balanceAfter = parseFloat(tx.balanceAfter);
    dto.accountId = tx.accountId;
    dto.accountCurrency = tx.account?.currency ?? 'USD';
    dto.cryptoToken = tx.account?.cryptoToken ?? null;
    dto.date = tx.date;
    return dto;
  }
}
