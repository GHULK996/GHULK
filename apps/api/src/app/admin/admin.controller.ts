import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminCreateUserDto } from './dto/create-user.dto';
import { AdminUpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { User, UserRole, UserStatus } from '../users/entities/user.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateAccountDto } from '../accounts/dto/create-account.dto';
import { UpdateAccountDto } from '../accounts/dto/update-account.dto';
import { CreateTransactionDto } from '../accounts/dto/create-transaction.dto';
import { TopUpRequestStatus } from '../accounts/entities/top-up-request.entity';
import { TransferRequestStatus } from '../accounts/entities/transfer-request.entity';
import { InvestmentStatus } from '../accounts/entities/investment.entity';
import { CreateInvestmentDto } from '../accounts/dto/create-investment.dto';
import { CreateInterestRuleDto } from '../accounts/dto/create-interest-rule.dto';
import { UpdateInterestRuleDto } from '../accounts/dto/update-interest-rule.dto';
import { UpdateSettingsDto } from '../settings/dto/update-settings.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  getUsersForAdmin(
    @CurrentUser() user: User,
    @Query('search') search?: string,
    @Query('status') status?: UserStatus,
  ) {
    return this.adminService.getUsersForAdmin(user.id, { search, status });
  }

  @Get('users/pending')
  getPendingUsers() {
    return this.adminService.getPendingUsers();
  }

  @Post('users')
  createUser(@Body() dto: AdminCreateUserDto) {
    return this.adminService.createUser(dto);
  }

  @Patch('users/:id/approve')
  approveUser(@Param('id') id: string) {
    return this.adminService.approveUser(id);
  }

  @Patch('users/:id/reject')
  rejectUser(@Param('id') id: string) {
    return this.adminService.rejectUser(id);
  }

  @Patch('users/:id')
  updateUser(@Param('id') id: string, @Body() dto: AdminUpdateUserDto) {
    return this.adminService.updateUser(id, dto);
  }

  @Delete('users/:id')
  deleteUser(@Param('id') id: string) {
    return this.adminService.deleteUser(id);
  }

  @Patch('users/:id/regenerate-passkey')
  regeneratePasskey(@Param('id') id: string) {
    return this.adminService.regeneratePasskey(id);
  }

  // ─── User detail ──────────────────────────────────────────────────────────────

  @Get('users/:id')
  getUserById(@Param('id') id: string) {
    return this.adminService.findUserById(id);
  }

  // ─── Account management ───────────────────────────────────────────────────────

  @Get('users/:userId/accounts')
  getAccountsByUser(@Param('userId') userId: string) {
    return this.adminService.getAccountsByUserId(userId);
  }

  @Get('users/:userId/accounts/summary')
  getAccountSummary(@Param('userId') userId: string) {
    return this.adminService.getAccountSummary(userId);
  }

  @Post('users/:userId/accounts')
  createAccount(
    @Param('userId') userId: string,
    @Body() dto: CreateAccountDto
  ) {
    return this.adminService.createAccount(userId, dto);
  }

  @Patch('accounts/:id')
  updateAccount(@Param('id') id: string, @Body() dto: UpdateAccountDto) {
    return this.adminService.updateAccount(id, dto);
  }

  @Delete('accounts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteAccount(@Param('id') id: string) {
    return this.adminService.deleteAccount(id);
  }

  @Patch('accounts/:id/priority')
  setAccountPriority(@Param('id') id: string) {
    return this.adminService.setAccountPriority(id);
  }

  @Patch('accounts/:id/toggle')
  toggleAccountActive(@Param('id') id: string) {
    return this.adminService.toggleAccountActive(id);
  }

  @Get('accounts/:id/transactions')
  getAccountTransactions(
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminService.getAccountTransactions(id, {
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Post('accounts/:id/transactions')
  addAccountTransaction(
    @Param('id') id: string,
    @Body() dto: CreateTransactionDto
  ) {
    return this.adminService.addAccountTransaction(id, dto);
  }

  // ─── Top-Up Request management ────────────────────────────────────────────────

  @Get('users/:userId/topup-requests')
  getTopUpRequestsByUser(@Param('userId') userId: string) {
    return this.adminService.getTopUpRequestsByUser(userId);
  }

  @Get('topup-requests')
  getTopUpRequests(@Query('status') status?: TopUpRequestStatus) {
    return this.adminService.getTopUpRequests(status);
  }

  @Patch('topup-requests/:id/approve')
  approveTopUp(@Param('id') id: string, @CurrentUser() user: User) {
    return this.adminService.approveTopUp(id, user.id);
  }

  @Patch('topup-requests/:id/reject')
  rejectTopUp(@Param('id') id: string, @CurrentUser() user: User) {
    return this.adminService.rejectTopUp(id, user.id);
  }

  // ─── Transfer Request management ─────────────────────────────────────────────

  @Get('users/:userId/transfer-requests')
  getTransferRequestsByUser(@Param('userId') userId: string) {
    return this.adminService.getTransferRequestsByUser(userId);
  }

  @Get('transfer-requests')
  getTransferRequests(@Query('status') status?: TransferRequestStatus) {
    return this.adminService.getTransferRequests(status);
  }

  @Patch('transfer-requests/:id/approve')
  approveTransfer(@Param('id') id: string, @CurrentUser() user: User) {
    return this.adminService.approveTransfer(id, user.id);
  }

  @Patch('transfer-requests/:id/reject')
  rejectTransfer(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() body: { reason?: string },
  ) {
    return this.adminService.rejectTransfer(id, user.id, body?.reason);
  }

  // ─── Investment management ──────────────────────────────────────────────────

  @Get('users/:userId/investments')
  getInvestmentsByUser(@Param('userId') userId: string) {
    return this.adminService.getInvestmentsByUser(userId);
  }

  @Post('users/:userId/investments')
  createInvestment(
    @Param('userId') userId: string,
    @Body() dto: CreateInvestmentDto,
    @CurrentUser() user: User,
  ) {
    return this.adminService.createInvestment(userId, dto, user.id);
  }

  @Get('investments')
  getAllInvestments(@Query('status') status?: InvestmentStatus) {
    return this.adminService.getAllInvestments(status);
  }

  @Patch('investments/:id/cancel')
  cancelInvestment(@Param('id') id: string) {
    return this.adminService.cancelInvestment(id);
  }

  @Patch('investments/:id/complete')
  completeInvestment(@Param('id') id: string) {
    return this.adminService.completeInvestment(id);
  }

  @Delete('investments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteInvestment(@Param('id') id: string) {
    return this.adminService.deleteInvestment(id);
  }

  // ─── Platform Settings ────────────────────────────────────────────────────────

  @Get('settings')
  getSettings() {
    return this.adminService.getSettings();
  }

  @Patch('settings')
  updateSettings(@Body() dto: UpdateSettingsDto) {
    return this.adminService.updateSettings(dto);
  }
  // ─── Interest Rules (per-user) ──────────────────────────────────────────────

  @Get('users/:userId/interest-rules')
  getInterestRulesByUser(@Param('userId') userId: string) {
    return this.adminService.getInterestRulesByUser(userId);
  }

  @Post('users/:userId/interest-rules')
  createInterestRule(
    @Param('userId') userId: string,
    @Body() dto: CreateInterestRuleDto,
  ) {
    return this.adminService.createInterestRule(userId, dto);
  }

  @Patch('interest-rules/:id')
  updateInterestRule(@Param('id') id: string, @Body() dto: UpdateInterestRuleDto) {
    return this.adminService.updateInterestRule(id, dto);
  }

  @Delete('interest-rules/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteInterestRule(@Param('id') id: string) {
    return this.adminService.deleteInterestRule(id);
  }}
