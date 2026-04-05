import { DatePipe } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import {
  ACCOUNT_TYPE_OPTIONS,
  CRYPTO_TOKEN_OPTIONS,
  Account,
  AccountInterestInfo,
  CryptoToken,
  Transaction,
} from '../../../core/models/account.model';
import { AccountsService } from '../../../core/services/accounts.service';
import { CryptoService } from '../../../core/services/crypto.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-account-detail',
  imports: [
    DatePipe,
    RouterLink,
    ButtonModule,
    TagModule,
    SkeletonModule,
    MessageModule,
    TranslateModule,
  ],
  templateUrl: './account-detail.component.html',
})
export class AccountDetailComponent implements OnInit, OnDestroy {
  readonly id = input.required<string>();

  private readonly accountsService = inject(AccountsService);
  private readonly messageService  = inject(MessageService);
  private readonly translate       = inject(TranslateService);
  private readonly router          = inject(Router);
  readonly cryptoService           = inject(CryptoService);
  private readonly authService     = inject(AuthService);

  readonly account       = signal<Account | null>(null);
  readonly transactions  = signal<Transaction[]>([]);
  readonly interestInfo  = signal<AccountInterestInfo | null>(null);
  readonly loading       = signal(true);
  readonly error         = signal<string | null>(null);
  readonly txLoading     = signal(false);

  // Pagination
  readonly txPage  = signal(1);
  readonly txTotal = signal(0);
  readonly txLimit = 20;

  ngOnInit(): void {
    this.cryptoService.startPolling(this.authService.currentUser()?.preferredCurrency ?? 'USD');
    this.load();
  }

  ngOnDestroy(): void {
    this.cryptoService.stopPolling();
  }

  setPriority(): void {
    const acc = this.account();
    if (!acc) return;
    this.accountsService.setPriority(acc.id).subscribe({
      next: () => {
        this.account.update((a) => a ? { ...a, isPriority: true } : a);
        this.messageService.add({
          severity: 'success',
          summary: this.translate.instant('accounts.toastPrioritySet'),
          life: 3000,
        });
      },
    });
  }

  toggleActive(): void {
    const acc = this.account();
    if (!acc) return;
    this.accountsService.toggleActive(acc.id).subscribe({
      next: (updated) => {
        this.account.set(updated);
        this.messageService.add({
          severity: 'success',
          summary: this.translate.instant('accounts.toastStatusToggled'),
          life: 3000,
        });
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/accounts']);
  }

  formatBalance(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  }

  formatCryptoBalance(account: Account): string {
    if (!account.cryptoToken) return '';
    return this.cryptoService.formatTokenAmount(account.balance, account.cryptoToken) + ' ' + account.cryptoToken;
  }

  getCryptoFiatValue(account: Account): number | null {
    if (!account.cryptoToken) return null;
    return this.cryptoService.getFiatValue(account.cryptoToken, account.balance);
  }

  get preferredCurrency(): string {
    return this.authService.currentUser()?.preferredCurrency ?? 'USD';
  }

  typeLabel(type: string): string {
    return ACCOUNT_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;
  }

  loadTransactions(page = 1): void {
    this.txPage.set(page);
    this.accountsService.getTransactions(this.id(), page, this.txLimit).subscribe({
      next: (res) => {
        this.transactions.set(res.data);
        this.txTotal.set(res.total);
      },
    });
  }

  get txTotalPages(): number {
    return Math.ceil(this.txTotal() / this.txLimit);
  }

  private load(): void {
    this.loading.set(true);
    this.accountsService.getAccount(this.id()).subscribe({
      next: (account) => {
        this.account.set(account);
        this.accountsService.getMyInterestInfo().subscribe({
          next: (infos) => {
            const info = infos.find(i => i.accountId === this.id());
            this.interestInfo.set(info ?? null);
          },
        });
        this.accountsService.getTransactions(this.id(), 1, this.txLimit).subscribe({
          next: (res) => {
            this.transactions.set(res.data);
            this.txTotal.set(res.total);
            this.loading.set(false);
          },
          error: () => {
            this.loading.set(false);
          },
        });
      },
      error: () => {
        this.error.set(this.translate.instant('accounts.errors.loadFailed'));
        this.loading.set(false);
      },
    });
  }
}
