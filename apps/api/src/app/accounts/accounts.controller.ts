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
} from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { CreateTopUpRequestDto } from './dto/create-top-up-request.dto';
import { CreateTransferRequestDto } from './dto/create-transfer-request.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  // ─── Static routes MUST come before /:id ─────────────────────────────────────

  @Get('summary')
  getSummary(@CurrentUser() user: User) {
    return this.accountsService.getSummary(user.id);
  }

  @Get('my-topup-requests')
  getMyTopUpRequests(@CurrentUser() user: User) {
    return this.accountsService.getUserTopUpRequests(user.id);
  }

  @Get('my-transfer-requests')
  getMyTransferRequests(@CurrentUser() user: User) {
    return this.accountsService.getUserTransferRequests(user.id);
  }

  @Get('my-investments')
  getMyInvestments(@CurrentUser() user: User) {
    return this.accountsService.getUserInvestments(user.id);
  }

  @Get('my-interest-info')
  getMyInterestInfo(@CurrentUser() user: User) {
    return this.accountsService.getInterestInfoForUser(user.id);
  }

  @Get('recent-transactions')
  getRecentTransactions(@CurrentUser() user: User, @Query('limit') limit?: string) {
    return this.accountsService.getRecentTransactions(user.id, limit ? parseInt(limit, 10) : 10);
  }

  @Patch('investments/:investmentId/accept')
  acceptInvestment(
    @Param('investmentId') investmentId: string,
    @CurrentUser() user: User,
    @Body('accountId') accountId: string,
  ) {
    return this.accountsService.acceptInvestment(investmentId, user.id, accountId);
  }

  @Patch('investments/:investmentId/decline')
  declineInvestment(
    @Param('investmentId') investmentId: string,
    @CurrentUser() user: User,
  ) {
    return this.accountsService.declineInvestment(investmentId, user.id);
  }

  @Get()
  getAccounts(@CurrentUser() user: User) {
    return this.accountsService.getAccountsByOwner(user.id);
  }

  @Post()
  createAccount(@CurrentUser() user: User, @Body() dto: CreateAccountDto) {
    return this.accountsService.createAccount(user.id, dto);
  }

  // ─── Parameterised routes ─────────────────────────────────────────────────────

  @Get(':id')
  getAccount(@Param('id') id: string, @CurrentUser() user: User) {
    return this.accountsService.getAccountByIdForOwner(id, user.id);
  }

  @Patch(':id')
  updateAccount(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: UpdateAccountDto
  ) {
    return this.accountsService.updateAccount(id, user.id, dto);
  }

  @Delete(':id')
  deleteAccount(@Param('id') id: string, @CurrentUser() user: User) {
    return this.accountsService.deleteAccount(id, user.id);
  }

  @Patch(':id/priority')
  setPriority(@Param('id') id: string, @CurrentUser() user: User) {
    return this.accountsService.setPriority(id, user.id);
  }

  @Patch(':id/toggle')
  toggleActive(@Param('id') id: string, @CurrentUser() user: User) {
    return this.accountsService.toggleActive(id, user.id);
  }

  @Get(':id/transactions')
  getTransactions(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.accountsService.getTransactions(id, user.id, {
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Post(':id/transactions')
  addTransaction(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: CreateTransactionDto
  ) {
    return this.accountsService.addTransaction(id, user.id, dto);
  }

  @Post(':id/topup-requests')
  createTopUpRequest(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: CreateTopUpRequestDto
  ) {
    return this.accountsService.createTopUpRequest(id, user.id, dto);
  }

  @Post(':id/transfer-requests')
  createTransferRequest(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: CreateTransferRequestDto
  ) {
    return this.accountsService.createTransferRequest(id, user.id, dto);
  }
}
