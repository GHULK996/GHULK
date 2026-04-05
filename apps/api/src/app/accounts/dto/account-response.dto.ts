import { Account } from '../entities/account.entity';
import { AccountType, Currency, CryptoToken } from '../accounts.constants';
import { TransactionResponseDto } from './transaction-response.dto';

export class AccountResponseDto {
  id: string;
  name: string;
  type: AccountType;
  currency: Currency;
  cryptoToken: CryptoToken | null;
  balance: number;
  isActive: boolean;
  isPriority: boolean;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  transactions?: TransactionResponseDto[];

  static fromEntity(account: Account, includeTransactions = false): AccountResponseDto {
    const dto = new AccountResponseDto();
    dto.id = account.id;
    dto.name = account.name;
    dto.type = account.type;
    dto.currency = account.currency;
    dto.cryptoToken = account.cryptoToken ?? null;
    dto.balance = parseFloat(account.balance);
    dto.isActive = account.isActive;
    dto.isPriority = account.isPriority;
    dto.ownerId = account.ownerId;
    dto.createdAt = account.createdAt;
    dto.updatedAt = account.updatedAt;

    if (includeTransactions && account.transactions) {
      dto.transactions = account.transactions.map(TransactionResponseDto.fromEntity);
    }

    return dto;
  }
}
