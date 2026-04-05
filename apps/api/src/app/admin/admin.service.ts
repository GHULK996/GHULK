import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { AdminCreateUserDto } from './dto/create-user.dto';
import { AdminUpdateUserDto } from './dto/update-user.dto';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { AccountsService } from '../accounts/accounts.service';
import { CreateAccountDto } from '../accounts/dto/create-account.dto';
import { UpdateAccountDto } from '../accounts/dto/update-account.dto';
import { CreateTransactionDto } from '../accounts/dto/create-transaction.dto';
import { SetBalanceDto } from '../accounts/dto/set-balance.dto';
import { TopUpRequestStatus } from '../accounts/entities/top-up-request.entity';
import { TransferRequestStatus } from '../accounts/entities/transfer-request.entity';
import { InvestmentStatus } from '../accounts/entities/investment.entity';
import { CreateInvestmentDto } from '../accounts/dto/create-investment.dto';
import { CreateInterestRuleDto } from '../accounts/dto/create-interest-rule.dto';
import { UpdateInterestRuleDto } from '../accounts/dto/update-interest-rule.dto';
import { UserStatus } from '../users/entities/user.entity';
import { SettingsService } from '../settings/settings.service';
import { UpdateSettingsDto } from '../settings/dto/update-settings.dto';

export interface WithPasskey {
  user: UserResponseDto;
  passkey: string;
}

@Injectable()
export class AdminService {
  constructor(
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly accountsService: AccountsService,
    private readonly settingsService: SettingsService
  ) {}

  async getAllUsers(): Promise<UserResponseDto[]> {
    const users = await this.usersService.findAll();
    return users.map(UserResponseDto.fromEntity);
  }

  async getUsersForAdmin(
    currentUserId: string,
    filters?: { search?: string; status?: UserStatus },
  ): Promise<UserResponseDto[]> {
    const users = await this.usersService.getUsersForAdmin(currentUserId, filters);
    return users.map(UserResponseDto.fromEntity);
  }

  async getPendingUsers(): Promise<UserResponseDto[]> {
    const users = await this.usersService.findPending();
    return users.map(UserResponseDto.fromEntity);
  }

  async createUser(dto: AdminCreateUserDto): Promise<WithPasskey> {
    const { user, plainPasskey } = await this.usersService.createActive(dto);

    this.mailService.sendManualAccountCreated({
      to: user.email,
      fullName: `${user.firstName} ${user.lastName}`,
      username: user.username,
      passkey: plainPasskey,
      lang: user.preferredLanguage,
    });

    return { user: UserResponseDto.fromEntity(user), passkey: plainPasskey };
  }

  async approveUser(id: string): Promise<WithPasskey> {
    const { user, plainPasskey } = await this.usersService.approve(id);

    this.mailService.sendApprovalWithPasskey({
      to: user.email,
      fullName: `${user.firstName} ${user.lastName}`,
      username: user.username,
      passkey: plainPasskey,
      lang: user.preferredLanguage,
    });

    return { user: UserResponseDto.fromEntity(user), passkey: plainPasskey };
  }

  async rejectUser(id: string): Promise<UserResponseDto> {
    const user = await this.usersService.reject(id);

    this.mailService.sendRejectionNotice({
      to: user.email,
      fullName: `${user.firstName} ${user.lastName}`,
      lang: user.preferredLanguage,
    });

    return UserResponseDto.fromEntity(user);
  }

  async updateUser(
    id: string,
    dto: AdminUpdateUserDto
  ): Promise<UserResponseDto> {
    const user = await this.usersService.update(id, dto);

    // If a new passkey was set, email it to the user
    if (dto.newPasskey) {
      this.mailService.sendApprovalWithPasskey({
        to: user.email,
        fullName: `${user.firstName} ${user.lastName}`,
        username: user.username,
        passkey: dto.newPasskey,
        lang: user.preferredLanguage,
      });
    }

    return UserResponseDto.fromEntity(user);
  }

  async deleteUser(id: string): Promise<{ message: string }> {
    await this.usersService.delete(id);
    return { message: 'errors.userDeleted' };
  }

  async regeneratePasskey(id: string): Promise<WithPasskey> {
    const { user, plainPasskey } = await this.usersService.regeneratePasskey(id);

    this.mailService.sendApprovalWithPasskey({
      to: user.email,
      fullName: `${user.firstName} ${user.lastName}`,
      username: user.username,
      passkey: plainPasskey,
      lang: user.preferredLanguage,
    });

    return { user: UserResponseDto.fromEntity(user), passkey: plainPasskey };
  }

  async findUserById(id: string): Promise<UserResponseDto> {
    const user = await this.usersService.findByIdOrThrow(id);
    return UserResponseDto.fromEntity(user);
  }

  // ─── Account delegation ───────────────────────────────────────────────────────

  getAccountsByUserId(userId: string) {
    return this.accountsService.adminGetAccountsByUserId(userId);
  }

  getAccountSummary(userId: string) {
    return this.accountsService.adminGetSummary(userId);
  }

  createAccount(userId: string, dto: CreateAccountDto) {
    return this.accountsService.adminCreateAccount(userId, dto);
  }

  updateAccount(id: string, dto: UpdateAccountDto) {
    return this.accountsService.adminUpdateAccount(id, dto);
  }

  deleteAccount(id: string) {
    return this.accountsService.adminDeleteAccount(id);
  }

  setAccountPriority(id: string) {
    return this.accountsService.adminSetPriority(id);
  }

  toggleAccountActive(id: string) {
    return this.accountsService.adminToggleActive(id);
  }

  getAccountTransactions(accountId: string, pagination?: { page?: number; limit?: number }) {
    return this.accountsService.adminGetTransactions(accountId, pagination);
  }

  addAccountTransaction(accountId: string, dto: CreateTransactionDto) {
    return this.accountsService.adminAddTransaction(accountId, dto);
  }

  setAccountBalance(id: string, dto: SetBalanceDto) {
    return this.accountsService.adminSetBalance(id, dto.balance);
  }

  // ─── Top-Up Request delegation ────────────────────────────────────────────────

  getTopUpRequestsByUser(userId: string) {
    return this.accountsService.adminGetTopUpRequestsByUser(userId);
  }

  getTopUpRequests(status?: TopUpRequestStatus) {
    return this.accountsService.adminGetTopUpRequests(status);
  }

  approveTopUp(id: string, adminId: string) {
    return this.accountsService.adminApproveTopUp(id, adminId);
  }

  rejectTopUp(id: string, adminId: string) {
    return this.accountsService.adminRejectTopUp(id, adminId);
  }

  // ─── Transfer Request delegation ──────────────────────────────────────────────

  getTransferRequestsByUser(userId: string) {
    return this.accountsService.adminGetTransferRequestsByUser(userId);
  }

  getTransferRequests(status?: TransferRequestStatus) {
    return this.accountsService.adminGetTransferRequests(status);
  }

  approveTransfer(id: string, adminId: string) {
    return this.accountsService.adminApproveTransfer(id, adminId);
  }

  rejectTransfer(id: string, adminId: string, reason?: string) {
    return this.accountsService.adminRejectTransfer(id, adminId, reason);
  }

  // ─── Investment delegation ──────────────────────────────────────────────────

  getInvestmentsByUser(userId: string) {
    return this.accountsService.adminGetInvestmentsByUser(userId);
  }

  createInvestment(userId: string, dto: CreateInvestmentDto, adminId: string) {
    return this.accountsService.adminCreateInvestment(userId, dto, adminId);
  }

  getAllInvestments(status?: InvestmentStatus) {
    return this.accountsService.adminGetAllInvestments(status);
  }

  cancelInvestment(id: string) {
    return this.accountsService.adminCancelInvestment(id);
  }

  completeInvestment(id: string) {
    return this.accountsService.adminCompleteInvestment(id);
  }

  deleteInvestment(id: string) {
    return this.accountsService.adminDeleteInvestment(id);
  }

  // ─── Platform Settings ────────────────────────────────────────────────────────

  getSettings() {
    return this.settingsService.getSettings();
  }

  updateSettings(dto: UpdateSettingsDto) {
    return this.settingsService.updateSettings(dto);
  }

  // ─── Interest Rules delegation (per-user) ──────────────────────────────────

  getInterestRulesByUser(userId: string) {
    return this.accountsService.adminGetInterestRulesByUser(userId);
  }

  createInterestRule(userId: string, dto: CreateInterestRuleDto) {
    return this.accountsService.adminCreateInterestRule(userId, dto);
  }

  updateInterestRule(id: string, dto: UpdateInterestRuleDto) {
    return this.accountsService.adminUpdateInterestRule(id, dto);
  }

  deleteInterestRule(id: string) {
    return this.accountsService.adminDeleteInterestRule(id);
  }
}
