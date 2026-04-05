import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from './entities/account.entity';
import { Transaction } from './entities/transaction.entity';
import { TopUpRequest } from './entities/top-up-request.entity';
import { TransferRequest } from './entities/transfer-request.entity';
import { Investment } from './entities/investment.entity';
import { InterestRule } from './entities/interest-rule.entity';
import { InterestPayout } from './entities/interest-payout.entity';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Account, Transaction, TopUpRequest, TransferRequest, Investment, InterestRule, InterestPayout])],
  controllers: [AccountsController],
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
