import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Account } from './entities/account.entity';
import { Transaction } from './entities/transaction.entity';
import { TopUpRequest, TopUpRequestStatus } from './entities/top-up-request.entity';
import { TransferRequest, TransferRequestStatus } from './entities/transfer-request.entity';
import { Investment, InvestmentStatus } from './entities/investment.entity';
import { InterestRule } from './entities/interest-rule.entity';
import { InterestPayout } from './entities/interest-payout.entity';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { CreateTopUpRequestDto } from './dto/create-top-up-request.dto';
import { CreateTransferRequestDto } from './dto/create-transfer-request.dto';
import { CreateInvestmentDto } from './dto/create-investment.dto';
import { AccountResponseDto } from './dto/account-response.dto';
import { TransactionResponseDto } from './dto/transaction-response.dto';
import { AccountSummaryDto } from './dto/account-summary.dto';
import { TopUpRequestResponseDto } from './dto/top-up-request-response.dto';
import { TransferRequestResponseDto } from './dto/transfer-request-response.dto';
import { InvestmentResponseDto } from './dto/investment-response.dto';
import { InterestRuleResponseDto } from './dto/interest-rule-response.dto';
import { CreateInterestRuleDto } from './dto/create-interest-rule.dto';
import { UpdateInterestRuleDto } from './dto/update-interest-rule.dto';
import { AccountInterestInfoDto } from './dto/account-interest-info.dto';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(TopUpRequest)
    private readonly topUpRepo: Repository<TopUpRequest>,
    @InjectRepository(TransferRequest)
    private readonly transferRepo: Repository<TransferRequest>,
    @InjectRepository(Investment)
    private readonly investmentRepo: Repository<Investment>,
    @InjectRepository(InterestRule)
    private readonly interestRuleRepo: Repository<InterestRule>,
    @InjectRepository(InterestPayout)
    private readonly interestPayoutRepo: Repository<InterestPayout>,
    private readonly dataSource: DataSource
  ) {}

  // ─── User-scoped methods (verify ownership) ──────────────────────────────────

  async getAccountsByOwner(ownerId: string): Promise<AccountResponseDto[]> {
    const accounts = await this.accountRepo.find({
      where: { ownerId },
      order: { createdAt: 'DESC' },
    });
    return accounts.map((a) => AccountResponseDto.fromEntity(a));
  }

  async getAccountByIdForOwner(
    id: string,
    ownerId: string
  ): Promise<AccountResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id, ownerId } });
    if (!account) throw new NotFoundException('Account not found');
    return AccountResponseDto.fromEntity(account);
  }

  async getSummary(ownerId: string): Promise<AccountSummaryDto> {
    const accounts = await this.accountRepo.find({ where: { ownerId } });
    return this.buildSummary(accounts);
  }

  async createAccount(
    ownerId: string,
    dto: CreateAccountDto
  ): Promise<AccountResponseDto> {
    const account = this.accountRepo.create({
      ...dto,
      ownerId,
      cryptoToken: dto.type === 'CRYPTO' ? (dto.cryptoToken ?? null) : null,
    });
    const saved = await this.accountRepo.save(account);
    return AccountResponseDto.fromEntity(saved);
  }

  async updateAccount(
    id: string,
    ownerId: string,
    dto: UpdateAccountDto
  ): Promise<AccountResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id, ownerId } });
    if (!account) throw new NotFoundException('Account not found');
    Object.assign(account, dto);
    const saved = await this.accountRepo.save(account);
    return AccountResponseDto.fromEntity(saved);
  }

  async setPriority(id: string, ownerId: string): Promise<AccountResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id, ownerId } });
    if (!account) throw new NotFoundException('Account not found');
    return this.runSetPriority(id, ownerId);
  }

  async toggleActive(id: string, ownerId: string): Promise<AccountResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id, ownerId } });
    if (!account) throw new NotFoundException('Account not found');
    account.isActive = !account.isActive;
    const saved = await this.accountRepo.save(account);
    return AccountResponseDto.fromEntity(saved);
  }

  async deleteAccount(id: string, ownerId: string): Promise<void> {
    const account = await this.accountRepo.findOne({ where: { id, ownerId } });
    if (!account) throw new NotFoundException('Account not found');
    await this.accountRepo.remove(account);
  }

  async getRecentTransactions(
    ownerId: string,
    limit = 10,
  ): Promise<TransactionResponseDto[]> {
    const accounts = await this.accountRepo.find({ where: { ownerId }, select: ['id'] });
    if (accounts.length === 0) return [];
    const accountIds = accounts.map(a => a.id);

    const txs = await this.transactionRepo
      .createQueryBuilder('tx')
      .leftJoinAndSelect('tx.account', 'account')
      .where('tx.accountId IN (:...accountIds)', { accountIds })
      .orderBy('tx.date', 'DESC')
      .take(limit)
      .getMany();

    return txs.map(TransactionResponseDto.fromEntity);
  }

  async getTransactions(
    accountId: string,
    ownerId: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<{ data: TransactionResponseDto[]; total: number; page: number; limit: number }> {
    const account = await this.accountRepo.findOne({
      where: { id: accountId, ownerId },
    });
    if (!account) throw new NotFoundException('Account not found');

    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 20;
    const [txs, total] = await this.transactionRepo.findAndCount({
      where: { accountId },
      relations: ['account'],
      order: { date: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data: txs.map(TransactionResponseDto.fromEntity), total, page, limit };
  }

  async addTransaction(
    accountId: string,
    ownerId: string,
    dto: CreateTransactionDto
  ): Promise<TransactionResponseDto> {
    const account = await this.accountRepo.findOne({
      where: { id: accountId, ownerId },
    });
    if (!account) throw new NotFoundException('Account not found');
    if (!account.isActive)
      throw new BadRequestException('Cannot add transactions to an inactive account');
    return this.runAddTransaction(account, dto);
  }

  // ─── Top-Up Request methods (user) ────────────────────────────────────────────

  async createTopUpRequest(
    accountId: string,
    userId: string,
    dto: CreateTopUpRequestDto
  ): Promise<TopUpRequestResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id: accountId, ownerId: userId } });
    if (!account) throw new NotFoundException('Account not found');
    if (!account.isActive) throw new BadRequestException('Account is inactive');

    const req = this.topUpRepo.create({
      accountId,
      userId,
      amount: dto.amount.toString() as unknown as string,
      note: dto.note ?? null,
      status: 'PENDING',
    });
    const saved = await this.topUpRepo.save(req);
    const withRelations = await this.topUpRepo.findOne({
      where: { id: saved.id },
      relations: ['account', 'user'],
    });
    return TopUpRequestResponseDto.fromEntity(withRelations!);
  }

  async getUserTopUpRequests(userId: string): Promise<TopUpRequestResponseDto[]> {
    const requests = await this.topUpRepo.find({
      where: { userId },
      relations: ['account', 'user'],
      order: { requestedAt: 'DESC' },
    });
    return requests.map(TopUpRequestResponseDto.fromEntity);
  }

  // ─── Top-Up Request methods (admin) ──────────────────────────────────────────

  async adminGetTopUpRequestsByUser(userId: string): Promise<TopUpRequestResponseDto[]> {
    const requests = await this.topUpRepo.find({
      where: { userId },
      relations: ['account', 'user'],
      order: { requestedAt: 'DESC' },
    });
    return requests.map(TopUpRequestResponseDto.fromEntity);
  }

  async adminGetTopUpRequests(status?: TopUpRequestStatus): Promise<TopUpRequestResponseDto[]> {
    const where = status ? { status } : {};
    const requests = await this.topUpRepo.find({
      where,
      relations: ['account', 'user'],
      order: { requestedAt: 'DESC' },
    });
    return requests.map(TopUpRequestResponseDto.fromEntity);
  }

  async adminApproveTopUp(id: string, adminId: string): Promise<TopUpRequestResponseDto> {
    const req = await this.topUpRepo.findOne({ where: { id }, relations: ['account', 'user'] });
    if (!req) throw new NotFoundException('Top-up request not found');
    if (req.status !== 'PENDING') throw new BadRequestException('Request is not pending');

    // Atomically: update request status + add DEPOSIT transaction + update balance
    const account = await this.accountRepo.findOne({ where: { id: req.accountId } });
    if (!account) throw new NotFoundException('Account not found');

    const depositDto: CreateTransactionDto = {
      type: 'DEPOSIT',
      amount: parseFloat(req.amount),
      description: `Top-up approved${req.note ? ': ' + req.note : ''}`,
    };

    await this.runAddTransaction(account, depositDto);

    req.status = 'APPROVED';
    req.reviewedAt = new Date();
    req.reviewedById = adminId;
    const saved = await this.topUpRepo.save(req);
    const withRelations = await this.topUpRepo.findOne({
      where: { id: saved.id },
      relations: ['account', 'user'],
    });
    return TopUpRequestResponseDto.fromEntity(withRelations!);
  }

  async adminRejectTopUp(id: string, adminId: string): Promise<TopUpRequestResponseDto> {
    const req = await this.topUpRepo.findOne({ where: { id }, relations: ['account', 'user'] });
    if (!req) throw new NotFoundException('Top-up request not found');
    if (req.status !== 'PENDING') throw new BadRequestException('Request is not pending');

    req.status = 'REJECTED';
    req.reviewedAt = new Date();
    req.reviewedById = adminId;
    const saved = await this.topUpRepo.save(req);
    const withRelations = await this.topUpRepo.findOne({
      where: { id: saved.id },
      relations: ['account', 'user'],
    });
    return TopUpRequestResponseDto.fromEntity(withRelations!);
  }

  // ─── Admin-scoped methods (no ownership check) ───────────────────────────────

  async adminGetAccountsByUserId(userId: string): Promise<AccountResponseDto[]> {
    const accounts = await this.accountRepo.find({
      where: { ownerId: userId },
      order: { createdAt: 'DESC' },
    });
    return accounts.map((a) => AccountResponseDto.fromEntity(a));
  }

  async adminGetAccountById(id: string): Promise<AccountResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id } });
    if (!account) throw new NotFoundException('Account not found');
    return AccountResponseDto.fromEntity(account);
  }

  async adminGetSummary(userId: string): Promise<AccountSummaryDto> {
    const accounts = await this.accountRepo.find({ where: { ownerId: userId } });
    return this.buildSummary(accounts);
  }

  async adminCreateAccount(
    userId: string,
    dto: CreateAccountDto
  ): Promise<AccountResponseDto> {
    const account = this.accountRepo.create({
      ...dto,
      ownerId: userId,
      cryptoToken: dto.type === 'CRYPTO' ? (dto.cryptoToken ?? null) : null,
    });
    const saved = await this.accountRepo.save(account);
    return AccountResponseDto.fromEntity(saved);
  }

  async adminUpdateAccount(
    id: string,
    dto: UpdateAccountDto
  ): Promise<AccountResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id } });
    if (!account) throw new NotFoundException('Account not found');
    Object.assign(account, dto);
    const saved = await this.accountRepo.save(account);
    return AccountResponseDto.fromEntity(saved);
  }

  async adminSetPriority(id: string): Promise<AccountResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id } });
    if (!account) throw new NotFoundException('Account not found');
    return this.runSetPriority(id, account.ownerId);
  }

  async adminToggleActive(id: string): Promise<AccountResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id } });
    if (!account) throw new NotFoundException('Account not found');
    account.isActive = !account.isActive;
    const saved = await this.accountRepo.save(account);
    return AccountResponseDto.fromEntity(saved);
  }

  async adminSetBalance(id: string, balance: number): Promise<AccountResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id } });
    if (!account) throw new NotFoundException('Account not found');
    const precision = account.type === 'CRYPTO' ? 8 : 2;
    account.balance = balance.toFixed(precision) as unknown as string;
    const saved = await this.accountRepo.save(account);
    return AccountResponseDto.fromEntity(saved);
  }

  async adminDeleteAccount(id: string): Promise<void> {
    const account = await this.accountRepo.findOne({ where: { id } });
    if (!account) throw new NotFoundException('Account not found');
    await this.accountRepo.remove(account);
  }

  async adminGetTransactions(
    accountId: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<{ data: TransactionResponseDto[]; total: number; page: number; limit: number }> {
    const account = await this.accountRepo.findOne({ where: { id: accountId } });
    if (!account) throw new NotFoundException('Account not found');

    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 20;
    const [txs, total] = await this.transactionRepo.findAndCount({
      where: { accountId },
      relations: ['account'],
      order: { date: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data: txs.map(TransactionResponseDto.fromEntity), total, page, limit };
  }

  async adminAddTransaction(
    accountId: string,
    dto: CreateTransactionDto
  ): Promise<TransactionResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id: accountId } });
    if (!account) throw new NotFoundException('Account not found');
    if (!account.isActive)
      throw new BadRequestException('Cannot add transactions to an inactive account');
    return this.runAddTransaction(account, dto);
  }

  // ─── Transfer Request methods (user) ──────────────────────────────────────────

  async createTransferRequest(
    accountId: string,
    userId: string,
    dto: CreateTransferRequestDto
  ): Promise<TransferRequestResponseDto> {
    const account = await this.accountRepo.findOne({ where: { id: accountId, ownerId: userId } });
    if (!account) throw new NotFoundException('Account not found');
    if (!account.isActive) throw new BadRequestException('Account is inactive');

    // Crypto accounts cannot do external transfers
    if (account.type === 'CRYPTO' && (dto.type === 'EXTERNAL_BANK' || dto.type === 'EXTERNAL_CRYPTO')) {
      throw new BadRequestException('External transfers are not allowed for crypto accounts');
    }

    const currentBalance = parseFloat(account.balance);
    if (dto.amount > currentBalance) throw new BadRequestException('Insufficient funds');

    if (dto.type === 'INTERNAL') {
      if (!dto.toAccountId) throw new BadRequestException('Target account is required for internal transfers');
      if (dto.toAccountId === accountId) throw new BadRequestException('Cannot transfer to the same account');
      const toAccount = await this.accountRepo.findOne({ where: { id: dto.toAccountId, ownerId: userId } });
      if (!toAccount) throw new NotFoundException('Target account not found');
      if (!toAccount.isActive) throw new BadRequestException('Target account is inactive');

      // Crypto <-> non-crypto internal transfers are not allowed
      const sourceIsCrypto = account.type === 'CRYPTO';
      const targetIsCrypto = toAccount.type === 'CRYPTO';
      if (sourceIsCrypto !== targetIsCrypto) {
        throw new BadRequestException('Transfers between crypto and non-crypto accounts are not allowed');
      }
      // Crypto-to-crypto must be same token
      if (sourceIsCrypto && targetIsCrypto && account.cryptoToken !== toAccount.cryptoToken) {
        throw new BadRequestException('Crypto transfers must be between accounts with the same token');
      }
    }

    // Internal transfers are executed immediately; external ones require admin approval
    if (dto.type === 'INTERNAL') {
      const toAccount = await this.accountRepo.findOne({ where: { id: dto.toAccountId!, ownerId: userId } });

      // Deduct from source
      const withdrawalDto: CreateTransactionDto = { type: 'TRANSFER', amount: dto.amount, description: dto.description };
      await this.runAddTransaction(account, withdrawalDto);

      // Deposit to target
      const depositDto: CreateTransactionDto = {
        type: 'DEPOSIT',
        amount: dto.amount,
        description: `Internal transfer from ${account.name}: ${dto.description}`,
      };
      await this.runAddTransaction(toAccount!, depositDto);

      const req = this.transferRepo.create({
        type: dto.type,
        accountId,
        userId,
        amount: dto.amount.toString() as unknown as string,
        description: dto.description,
        toAccountId: dto.toAccountId ?? null,
        beneficiaryName: null, iban: null, bic: null, bankName: null, walletAddress: null,
        status: 'APPROVED',
        reviewedAt: new Date(),
      });
      const saved = await this.transferRepo.save(req);
      return this.loadTransferWithRelations(saved.id);
    }

    const req = this.transferRepo.create({
      type: dto.type,
      accountId,
      userId,
      amount: dto.amount.toString() as unknown as string,
      description: dto.description,
      beneficiaryName: dto.beneficiaryName ?? null,
      iban: dto.iban ?? null,
      bic: dto.bic ?? null,
      bankName: dto.bankName ?? null,
      walletAddress: dto.walletAddress ?? null,
      toAccountId: dto.toAccountId ?? null,
      status: 'PENDING',
    });
    const saved = await this.transferRepo.save(req);
    return this.loadTransferWithRelations(saved.id);
  }

  async getUserTransferRequests(userId: string): Promise<TransferRequestResponseDto[]> {
    const requests = await this.transferRepo.find({
      where: { userId },
      relations: ['account', 'user', 'toAccount'],
      order: { requestedAt: 'DESC' },
    });
    return requests.map(TransferRequestResponseDto.fromEntity);
  }

  // ─── Transfer Request methods (admin) ────────────────────────────────────────

  async adminGetTransferRequestsByUser(userId: string): Promise<TransferRequestResponseDto[]> {
    const requests = await this.transferRepo.find({
      where: { userId },
      relations: ['account', 'user', 'toAccount'],
      order: { requestedAt: 'DESC' },
    });
    return requests.map(TransferRequestResponseDto.fromEntity);
  }

  async adminGetTransferRequests(status?: TransferRequestStatus): Promise<TransferRequestResponseDto[]> {
    const where = status ? { status } : {};
    const requests = await this.transferRepo.find({
      where,
      relations: ['account', 'user', 'toAccount'],
      order: { requestedAt: 'DESC' },
    });
    return requests.map(TransferRequestResponseDto.fromEntity);
  }

  async adminApproveTransfer(id: string, adminId: string): Promise<TransferRequestResponseDto> {
    const req = await this.transferRepo.findOne({ where: { id }, relations: ['account', 'user', 'toAccount'] });
    if (!req) throw new NotFoundException('Transfer request not found');
    if (req.status !== 'PENDING') throw new BadRequestException('Request is not pending');

    const account = await this.accountRepo.findOne({ where: { id: req.accountId } });
    if (!account) throw new NotFoundException('Source account not found');

    const amount = parseFloat(req.amount);
    const currentBalance = parseFloat(account.balance);
    if (amount > currentBalance) throw new BadRequestException('Insufficient funds in source account');

    // Deduct from source account
    const withdrawalDto: CreateTransactionDto = {
      type: 'TRANSFER',
      amount,
      description: req.description,
    };
    await this.runAddTransaction(account, withdrawalDto);

    // For internal transfers, deposit to target account
    if (req.type === 'INTERNAL' && req.toAccountId) {
      const toAccount = await this.accountRepo.findOne({ where: { id: req.toAccountId } });
      if (toAccount) {
        const depositDto: CreateTransactionDto = {
          type: 'DEPOSIT',
          amount,
          description: `Internal transfer from ${account.name}: ${req.description}`,
        };
        await this.runAddTransaction(toAccount, depositDto);
      }
    }

    req.status = 'APPROVED';
    req.reviewedAt = new Date();
    req.reviewedById = adminId;
    await this.transferRepo.save(req);
    return this.loadTransferWithRelations(id);
  }

  async adminRejectTransfer(id: string, adminId: string, reason?: string): Promise<TransferRequestResponseDto> {
    const req = await this.transferRepo.findOne({ where: { id }, relations: ['account', 'user', 'toAccount'] });
    if (!req) throw new NotFoundException('Transfer request not found');
    if (req.status !== 'PENDING') throw new BadRequestException('Request is not pending');

    req.status = 'REJECTED';
    req.rejectionReason = reason?.trim() || null;
    req.reviewedAt = new Date();
    req.reviewedById = adminId;
    await this.transferRepo.save(req);
    return this.loadTransferWithRelations(id);
  }

  private async loadTransferWithRelations(id: string): Promise<TransferRequestResponseDto> {
    const withRelations = await this.transferRepo.findOne({
      where: { id },
      relations: ['account', 'user', 'toAccount'],
    });
    return TransferRequestResponseDto.fromEntity(withRelations!);
  }

  // ─── Investment methods (user) ───────────────────────────────────────────────

  async getUserInvestments(userId: string): Promise<InvestmentResponseDto[]> {
    const investments = await this.investmentRepo.find({
      where: { userId },
      relations: ['user', 'sourceAccount'],
      order: { offeredAt: 'DESC' },
    });
    return investments.map(InvestmentResponseDto.fromEntity);
  }

  async acceptInvestment(
    investmentId: string,
    userId: string,
    accountId: string,
  ): Promise<InvestmentResponseDto> {
    const inv = await this.investmentRepo.findOne({
      where: { id: investmentId, userId },
      relations: ['user', 'sourceAccount'],
    });
    if (!inv) throw new NotFoundException('Investment not found');
    if (inv.status !== 'OFFERED') throw new BadRequestException('Investment is not in offered status');

    const account = await this.accountRepo.findOne({ where: { id: accountId, ownerId: userId } });
    if (!account) throw new NotFoundException('Account not found');
    if (!account.isActive) throw new BadRequestException('Account is inactive');

    const amount = parseFloat(inv.amount);
    const currentBalance = parseFloat(account.balance);
    if (amount > currentBalance) throw new BadRequestException('Insufficient funds');

    // Freeze funds: withdraw from account
    const withdrawalDto: CreateTransactionDto = {
      type: 'WITHDRAWAL',
      amount,
      description: `Investment frozen: ${inv.title ?? 'Investment'} (${inv.periodDays} days @ ${parseFloat(inv.roiPercentage)}% ROI)`,
    };
    await this.runAddTransaction(account, withdrawalDto);

    const now = new Date();
    const maturity = new Date(now);
    maturity.setDate(maturity.getDate() + inv.periodDays);

    inv.sourceAccountId = accountId;
    inv.status = 'ACTIVE';
    inv.acceptedAt = now;
    inv.maturityDate = maturity;
    await this.investmentRepo.save(inv);

    return this.loadInvestmentWithRelations(inv.id);
  }

  async declineInvestment(investmentId: string, userId: string): Promise<InvestmentResponseDto> {
    const inv = await this.investmentRepo.findOne({
      where: { id: investmentId, userId },
      relations: ['user', 'sourceAccount'],
    });
    if (!inv) throw new NotFoundException('Investment not found');
    if (inv.status !== 'OFFERED') throw new BadRequestException('Investment is not in offered status');

    inv.status = 'DECLINED';
    await this.investmentRepo.save(inv);
    return this.loadInvestmentWithRelations(inv.id);
  }

  // ─── Investment methods (admin) ─────────────────────────────────────────────

  async adminCreateInvestment(
    userId: string,
    dto: CreateInvestmentDto,
    adminId: string,
  ): Promise<InvestmentResponseDto> {
    const amount = dto.amount;
    const expectedReturn = Math.round(amount * (dto.roiPercentage / 100) * 100) / 100;

    const inv = this.investmentRepo.create({
      userId,
      amount: amount.toFixed(2) as unknown as string,
      periodDays: dto.periodDays,
      roiPercentage: dto.roiPercentage.toFixed(2) as unknown as string,
      expectedReturn: expectedReturn.toFixed(2) as unknown as string,
      title: dto.title ?? null,
      description: dto.description ?? null,
      status: 'OFFERED',
      createdById: adminId,
    });
    const saved = await this.investmentRepo.save(inv);
    return this.loadInvestmentWithRelations(saved.id);
  }

  async adminGetInvestmentsByUser(userId: string): Promise<InvestmentResponseDto[]> {
    const investments = await this.investmentRepo.find({
      where: { userId },
      relations: ['user', 'sourceAccount'],
      order: { offeredAt: 'DESC' },
    });
    return investments.map(InvestmentResponseDto.fromEntity);
  }

  async adminGetAllInvestments(status?: InvestmentStatus): Promise<InvestmentResponseDto[]> {
    const where = status ? { status } : {};
    const investments = await this.investmentRepo.find({
      where,
      relations: ['user', 'sourceAccount'],
      order: { offeredAt: 'DESC' },
    });
    return investments.map(InvestmentResponseDto.fromEntity);
  }

  async adminCancelInvestment(id: string): Promise<InvestmentResponseDto> {
    const inv = await this.investmentRepo.findOne({
      where: { id },
      relations: ['user', 'sourceAccount'],
    });
    if (!inv) throw new NotFoundException('Investment not found');
    if (inv.status !== 'OFFERED') throw new BadRequestException('Can only cancel offered investments');

    inv.status = 'CANCELLED';
    await this.investmentRepo.save(inv);
    return this.loadInvestmentWithRelations(inv.id);
  }

  async adminCompleteInvestment(id: string): Promise<InvestmentResponseDto> {
    const inv = await this.investmentRepo.findOne({
      where: { id },
      relations: ['user', 'sourceAccount'],
    });
    if (!inv) throw new NotFoundException('Investment not found');
    if (inv.status !== 'ACTIVE') throw new BadRequestException('Investment is not active');

    if (!inv.sourceAccountId) throw new BadRequestException('No source account linked');
    const account = await this.accountRepo.findOne({ where: { id: inv.sourceAccountId } });
    if (!account) throw new NotFoundException('Source account not found');

    const amount = parseFloat(inv.amount);
    const expectedReturn = parseFloat(inv.expectedReturn);
    const totalReturn = amount + expectedReturn;

    // Return principal + profit to source account
    const depositDto: CreateTransactionDto = {
      type: 'DEPOSIT',
      amount: totalReturn,
      description: `Investment matured: ${inv.title ?? 'Investment'} — Principal $${amount.toFixed(2)} + Return $${expectedReturn.toFixed(2)}`,
    };
    await this.runAddTransaction(account, depositDto);

    inv.status = 'COMPLETED';
    inv.completedAt = new Date();
    await this.investmentRepo.save(inv);
    return this.loadInvestmentWithRelations(inv.id);
  }

  async adminDeleteInvestment(id: string): Promise<void> {
    const inv = await this.investmentRepo.findOne({ where: { id } });
    if (!inv) throw new NotFoundException('Investment not found');
    if (inv.status === 'ACTIVE') throw new BadRequestException('Cannot delete an active investment');
    await this.investmentRepo.remove(inv);
  }

  private async loadInvestmentWithRelations(id: string): Promise<InvestmentResponseDto> {
    const inv = await this.investmentRepo.findOne({
      where: { id },
      relations: ['user', 'sourceAccount'],
    });
    return InvestmentResponseDto.fromEntity(inv!);
  }

  // ─── Interest Rule methods (admin, per-user) ──────────────────────────────

  async adminGetInterestRulesByUser(userId: string): Promise<InterestRuleResponseDto[]> {
    const rules = await this.interestRuleRepo.find({
      where: { userId },
      relations: ['account'],
      order: { createdAt: 'DESC' },
    });
    return rules.map(InterestRuleResponseDto.fromEntity);
  }

  async adminCreateInterestRule(userId: string, dto: CreateInterestRuleDto): Promise<InterestRuleResponseDto> {
    // Verify account belongs to user
    const account = await this.accountRepo.findOne({ where: { id: dto.accountId, ownerId: userId } });
    if (!account) throw new NotFoundException('Account not found for this user');

    // Only one rule per account
    const existing = await this.interestRuleRepo.findOne({ where: { accountId: dto.accountId } });
    if (existing) throw new BadRequestException('An interest rule already exists for this account');

    const rule = this.interestRuleRepo.create({
      userId,
      accountId: dto.accountId,
      monthlyRate: dto.monthlyRate.toFixed(2) as unknown as string,
      isActive: dto.isActive ?? true,
    });
    const saved = await this.interestRuleRepo.save(rule);
    // Reload with relation
    const full = await this.interestRuleRepo.findOne({ where: { id: saved.id }, relations: ['account'] });
    return InterestRuleResponseDto.fromEntity(full!);
  }

  async adminUpdateInterestRule(id: string, dto: UpdateInterestRuleDto): Promise<InterestRuleResponseDto> {
    const rule = await this.interestRuleRepo.findOne({ where: { id }, relations: ['account'] });
    if (!rule) throw new NotFoundException('Interest rule not found');

    if (dto.monthlyRate !== undefined) rule.monthlyRate = dto.monthlyRate.toFixed(2) as unknown as string;
    if (dto.isActive !== undefined) rule.isActive = dto.isActive;

    const saved = await this.interestRuleRepo.save(rule);
    const full = await this.interestRuleRepo.findOne({ where: { id: saved.id }, relations: ['account'] });
    return InterestRuleResponseDto.fromEntity(full!);
  }

  async adminDeleteInterestRule(id: string): Promise<void> {
    const rule = await this.interestRuleRepo.findOne({ where: { id } });
    if (!rule) throw new NotFoundException('Interest rule not found');
    await this.interestRuleRepo.remove(rule);
  }

  // ─── Interest info (user) ───────────────────────────────────────────────────

  async getInterestInfoForUser(userId: string): Promise<AccountInterestInfoDto[]> {
    const rules = await this.interestRuleRepo.find({
      where: { userId, isActive: true },
      relations: ['account'],
    });
    if (rules.length === 0) return [];

    const result: AccountInterestInfoDto[] = [];

    for (const rule of rules) {
      const account = rule.account;
      if (!account || !account.isActive) continue;

      const balance = parseFloat(account.balance);
      const monthlyRate = parseFloat(rule.monthlyRate);
      const estimatedMonthly = Math.round(balance * monthlyRate / 100 * 100) / 100;
      const dailyEarnings = Math.round(estimatedMonthly / 30 * 100) / 100;

      // Find last payout for this account
      const lastPayout = await this.interestPayoutRepo.findOne({
        where: { accountId: account.id },
        order: { paidAt: 'DESC' },
      });

      const lastPayoutDate = lastPayout ? lastPayout.paidAt : account.createdAt;
      const daysSinceLast = Math.floor(
        (Date.now() - new Date(lastPayoutDate).getTime()) / (1000 * 60 * 60 * 24)
      );
      const daysInCycle = 30;
      const progressPercent = Math.min(100, Math.round((daysSinceLast / daysInCycle) * 100));
      const accumulated = Math.round(dailyEarnings * Math.min(daysSinceLast, daysInCycle) * 100) / 100;

      const nextPayout = new Date(lastPayoutDate);
      nextPayout.setDate(nextPayout.getDate() + daysInCycle);

      const dto = new AccountInterestInfoDto();
      dto.accountId = account.id;
      dto.accountName = account.name;
      dto.accountType = account.type;
      dto.currency = account.currency;
      dto.balance = balance;
      dto.monthlyRate = monthlyRate;
      dto.estimatedMonthlyEarnings = estimatedMonthly;
      dto.dailyEarnings = dailyEarnings;
      dto.accumulatedEarnings = accumulated;
      dto.daysSinceLastPayout = daysSinceLast;
      dto.daysInCurrentCycle = daysInCycle;
      dto.progressPercent = progressPercent;
      dto.nextPayoutDate = nextPayout.toISOString();
      dto.lastPayoutDate = lastPayout ? lastPayout.paidAt.toISOString() : null;

      result.push(dto);
    }

    return result;
  }

  // ─── Private helpers ──────────────────────────────────────────────────────────

  private buildSummary(accounts: Account[]): AccountSummaryDto {
    const activeAccounts = accounts.filter((a) => a.isActive);
    const fiatAccounts = activeAccounts.filter((a) => a.type !== 'CRYPTO');
    const totalBalance = fiatAccounts.reduce(
      (sum, a) => sum + parseFloat(a.balance),
      0
    );
    const priorityRaw = accounts.find((a) => a.isPriority) ?? null;

    return {
      totalBalance: Math.round(totalBalance * 100) / 100,
      activeAccountsCount: activeAccounts.length,
      priorityAccount: priorityRaw
        ? AccountResponseDto.fromEntity(priorityRaw)
        : null,
    };
  }

  /** Atomically sets one account as priority and clears all others for that owner. */
  private async runSetPriority(
    id: string,
    ownerId: string
  ): Promise<AccountResponseDto> {
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      await qr.manager.update(Account, { ownerId }, { isPriority: false });
      await qr.manager.update(Account, { id }, { isPriority: true });
      await qr.commitTransaction();
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
    const updated = await this.accountRepo.findOne({ where: { id } });
    return AccountResponseDto.fromEntity(updated!);
  }

  /** Atomically creates a transaction and updates the account balance. */
  private async runAddTransaction(
    account: Account,
    dto: CreateTransactionDto
  ): Promise<TransactionResponseDto> {
    const currentBalance = parseFloat(account.balance);
    let newBalance: number;
    const isCrypto = account.type === 'CRYPTO';
    const precision = isCrypto ? 8 : 2;

    if (dto.type === 'DEPOSIT') {
      newBalance = currentBalance + dto.amount;
    } else {
      // WITHDRAWAL or TRANSFER
      if (dto.amount > currentBalance) {
        throw new BadRequestException('Insufficient funds');
      }
      newBalance = currentBalance - dto.amount;
    }

    newBalance = parseFloat(newBalance.toFixed(precision));

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    let savedTx: Transaction;
    try {
      await qr.manager.update(Account, { id: account.id }, { balance: newBalance.toFixed(precision) });
      const tx = qr.manager.create(Transaction, {
        accountId: account.id,
        type: dto.type,
        amount: dto.amount.toFixed(precision),
        description: dto.description ?? null,
        balanceAfter: newBalance.toFixed(precision),
      });
      savedTx = await qr.manager.save(Transaction, tx);
      await qr.commitTransaction();
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }

    // Attach account for DTO mapping (currency/cryptoToken)
    savedTx.account = account;
    return TransactionResponseDto.fromEntity(savedTx);
  }
}
