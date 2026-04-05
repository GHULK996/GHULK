import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageModule } from 'primeng/message';
import { MessageService } from 'primeng/api';
import { TranslateModule } from '@ngx-translate/core';
import { AccountsService } from '../../../core/services/accounts.service';
import { CryptoService } from '../../../core/services/crypto.service';
import { AuthService } from '../../../core/services/auth.service';
import { AccountFormComponent } from '../../../shared/components/account-form/account-form.component';
import {
  Account,
  AccountSummary,
  AccountType,
  CryptoToken,
  CreateAccountPayload,
  ACCOUNT_TYPE_OPTIONS,
  CRYPTO_TOKEN_OPTIONS,
} from '../../../core/models/account.model';

@Component({
  selector: 'app-account-list',
  imports: [
    ButtonModule,
    SkeletonModule,
    MessageModule,
    TranslateModule,
    AccountFormComponent,
  ],
  templateUrl: './account-list.component.html',
})
export class AccountListComponent implements OnInit, OnDestroy {
  private readonly accountsService = inject(AccountsService);
  private readonly messageService  = inject(MessageService);
  private readonly router          = inject(Router);
  readonly cryptoService           = inject(CryptoService);
  private readonly authService     = inject(AuthService);

  readonly accounts      = signal<Account[]>([]);
  readonly summary       = signal<AccountSummary | null>(null);
  readonly loading       = signal(true);
  readonly error         = signal<string | null>(null);

  // Per-card balance visibility toggle
  readonly balanceVisible = signal<Set<string>>(new Set());

  readonly accountFormVisible = signal(false);
  readonly accountFormLoading = signal(false);

  readonly totalBalance = computed(() => {
    const s = this.summary();
    if (!s) return null;
    // Add crypto fiat equivalent to the fiat-only total from server
    let cryptoFiat = 0;
    for (const a of this.accounts()) {
      if (a.isActive && a.type === 'CRYPTO' && a.cryptoToken) {
        const fiat = this.cryptoService.getFiatValue(a.cryptoToken, a.balance);
        if (fiat !== null) cryptoFiat += fiat;
      }
    }
    return { amount: s.totalBalance + cryptoFiat, currency: this.preferredCurrency };
  });

  ngOnInit(): void {
    this.cryptoService.startPolling(this.authService.currentUser()?.preferredCurrency ?? 'USD');
    this.load();
  }

  ngOnDestroy(): void {
    this.cryptoService.stopPolling();
  }

  toggleBalance(accountId: string, event: Event): void {
    event.stopPropagation();
    this.balanceVisible.update(set => {
      const next = new Set(set);
      if (next.has(accountId)) next.delete(accountId);
      else next.add(accountId);
      return next;
    });
  }

  isVisible(accountId: string): boolean {
    return this.balanceVisible().has(accountId);
  }

  goToDetail(account: Account): void {
    this.router.navigate(['/accounts', account.id]);
  }

  openCreateDialog(): void {
    this.accountFormVisible.set(true);
  }

  submitAccountForm(payload: CreateAccountPayload): void {
    this.accountFormLoading.set(true);
    this.accountsService.createAccount(payload).subscribe({
      next: (account) => {
        this.accounts.update((list) => [account, ...list]);
        this.accountFormVisible.set(false);
        this.accountFormLoading.set(false);
        this.messageService.add({ severity: 'success', summary: 'Account created', life: 3000 });
        this.reloadSummary();
      },
      error: () => {
        this.accountFormLoading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Failed to create account', life: 3000 });
      },
    });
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

  tokenLabel(token: CryptoToken): string {
    return CRYPTO_TOKEN_OPTIONS.find(o => o.value === token)?.label ?? token;
  }

  typeLabel(type: AccountType): string {
    return ACCOUNT_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;
  }

  private load(): void {
    this.loading.set(true);
    forkJoin([
      this.accountsService.getAccounts(),
      this.accountsService.getSummary(),
    ]).subscribe({
      next: ([accounts, summary]) => {
        this.accounts.set(accounts);
        this.summary.set(summary);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load accounts');
        this.loading.set(false);
      },
    });
  }

  private reloadSummary(): void {
    this.accountsService.getSummary().subscribe({ next: (s) => this.summary.set(s) });
  }
}
