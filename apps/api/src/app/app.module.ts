import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './users/entities/user.entity';
import { Account } from './accounts/entities/account.entity';
import { Transaction } from './accounts/entities/transaction.entity';
import { TopUpRequest } from './accounts/entities/top-up-request.entity';
import { TransferRequest } from './accounts/entities/transfer-request.entity';
import { Investment } from './accounts/entities/investment.entity';
import { InterestRule } from './accounts/entities/interest-rule.entity';
import { InterestPayout } from './accounts/entities/interest-payout.entity';
import { PlatformSettings } from './settings/entities/platform-settings.entity';
import { ChatRoom } from './chat/entities/chat-room.entity';
import { ChatMessage } from './chat/entities/chat-message.entity';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { MailModule } from './mail/mail.module';
import { AdminModule } from './admin/admin.module';
import { AccountsModule } from './accounts/accounts.module';
import { SettingsModule } from './settings/settings.module';
import { ChatModule } from './chat/chat.module';
import { CryptoModule } from './crypto/crypto.module';

@Module({
  imports: [
    // ── Config (env vars) ─────────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: 'apps/api/.env',
    }),

    // ── Database ──────────────────────────────────────────────────────────────
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get<string>('DB_USERNAME', 'postgres'),
        password: config.get<string>('DB_PASSWORD', 'postgres'),
        database: config.get<string>('DB_DATABASE', 'banking'),
        entities: [User, Account, Transaction, TopUpRequest, TransferRequest, Investment, InterestRule, InterestPayout, PlatformSettings, ChatRoom, ChatMessage],
        synchronize: true, // ⚠ disable in production, use migrations
        logging: process.env.NODE_ENV !== 'production',
      }),
    }),

    // ── Feature modules ───────────────────────────────────────────────────────
    UsersModule,
    MailModule,
    AuthModule,
    AdminModule,
    AccountsModule,
    SettingsModule,
    ChatModule,
    CryptoModule,
  ],
})
export class AppModule {}
