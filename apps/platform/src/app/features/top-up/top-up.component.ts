import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { AccountsService } from '../../core/services/accounts.service';
import { SettingsService } from '../../core/services/settings.service';
import { CryptoService } from '../../core/services/crypto.service';
import { AuthService } from '../../core/services/auth.service';
import { Account, TopUpRequest } from '../../core/models/account.model';
import { PlatformSettings } from '../../core/models/settings.model';

export type PaymentMethod = 'BANK' | 'CRYPTO';
export type WizardStep = 1 | 2 | 3 | 4;

@Component({
  selector: 'app-top-up',
  imports: [
    FormsModule,
    RouterLink,
    ButtonModule,
    InputNumberModule,
    InputTextModule,
    MessageModule,
    SkeletonModule,
    TranslateModule,
  ],
  templateUrl: './top-up.component.html',
})
export class TopUpComponent implements OnInit, OnDestroy {
  private readonly accountsService = inject(AccountsService);
  private readonly settingsService = inject(SettingsService);
  private readonly messageService = inject(MessageService);
  readonly cryptoService = inject(CryptoService);
  private readonly authService = inject(AuthService);

  // Data
  accounts = signal<Account[]>([]);
  requests = signal<TopUpRequest[]>([]);
  settings = signal<PlatformSettings | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  // Wizard state
  step = signal<WizardStep>(1);

  // Step 1: selected account
  selectedAccount = signal<Account | null>(null);

  // Step 2: payment method
  paymentMethod = signal<PaymentMethod | null>(null);

  // Step 3: amount + note
  amount = signal<number | null>(null);
  note = signal('');

  // Step 4: submitting
  submitting = signal(false);
  submitted = signal(false);

  readonly steps: { num: WizardStep; labelKey: string; icon: string }[] = [
    { num: 1, labelKey: 'topup.step1Label', icon: 'pi-credit-card' },
    { num: 2, labelKey: 'topup.step2Label', icon: 'pi-building-columns' },
    { num: 3, labelKey: 'topup.step3Label', icon: 'pi-pencil' },
    { num: 4, labelKey: 'topup.step4Label', icon: 'pi-eye' },
  ];

  // Derived
  activeAccounts = computed(() => this.accounts().filter((a) => a.isActive));

  minAmount = computed(() => this.settings()?.topUpMinAmount ?? 1000);

  hasBankOption = computed(() => true);

  hasCryptoOption = computed(() => true);

  hasAnyPaymentMethod = computed(() => true);

  isStep3Valid = computed(() => {
    const a = this.amount();
    if (a === null || a <= 0) return false;
    // Crypto accounts don't have a fiat minimum
    if (this.selectedAccount()?.type === 'CRYPTO') return true;
    return a >= this.minAmount();
  });

  ngOnInit(): void {
    this.cryptoService.startPolling(this.authService.currentUser()?.preferredCurrency ?? 'USD');
    forkJoin({
      accounts: this.accountsService.getAccounts(),
      requests: this.accountsService.getMyTopUpRequests(),
      settings: this.settingsService.getSettings(),
    }).subscribe({
      next: ({ accounts, requests, settings }) => {
        this.accounts.set(accounts);
        this.requests.set(requests);
        this.settings.set(settings);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('topup.loadError');
        this.loading.set(false);
      },
    });
  }

  // ─── Navigation ──────────────────────────────────────────────────────────────

  ngOnDestroy(): void {
    this.cryptoService.stopPolling();
  }

  goToStep(s: WizardStep): void {
    // Can only go back or to already-completed steps
    if (s < this.step()) this.step.set(s);
  }

  stepState(s: WizardStep): 'done' | 'active' | 'inactive' {
    const current = this.step();
    if (s < current) return 'done';
    if (s === current) return 'active';
    return 'inactive';
  }

  selectAccount(account: Account): void {
    this.selectedAccount.set(account);
    this.step.set(2);
  }

  selectMethod(method: PaymentMethod): void {
    this.paymentMethod.set(method);
    this.step.set(3);
  }

  goToReview(): void {
    if (this.isStep3Valid()) this.step.set(4);
  }

  submit(): void {
    const account = this.selectedAccount();
    if (!account || !this.isStep3Valid()) return;
    this.submitting.set(true);

    this.accountsService
      .createTopUpRequest(account.id, {
        amount: this.amount()!,
        note: this.note() || undefined,
      })
      .subscribe({
        next: (req) => {
          this.requests.update((list) => [req, ...list]);
          this.submitting.set(false);
          this.submitted.set(true);
        },
        error: (err) => {
          this.submitting.set(false);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: err?.error?.message ?? 'Failed to submit request.',
          });
        },
      });
  }

  startNew(): void {
    this.step.set(1);
    this.selectedAccount.set(null);
    this.paymentMethod.set(null);
    this.amount.set(null);
    this.note.set('');
    this.submitted.set(false);
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  statusClass(status: string): string {
    if (status === 'APPROVED') return 'active';
    if (status === 'REJECTED') return 'rejected';
    return 'pending';
  }

  formatAmount(amount: number, currency = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  }

  formatBalance(account: Account): string {
    if (account.type === 'CRYPTO' && account.cryptoToken) {
      return this.cryptoService.formatTokenAmount(account.balance, account.cryptoToken) + ' ' + account.cryptoToken;
    }
    return this.formatAmount(account.balance, account.currency);
  }

  get selectedIsCrypto(): boolean {
    return this.selectedAccount()?.type === 'CRYPTO';
  }

  get preferredCurrency(): string {
    return this.authService.currentUser()?.preferredCurrency ?? 'USD';
  }

  getCryptoFiatValue(amount: number): number | null {
    const account = this.selectedAccount();
    if (!account?.cryptoToken) return null;
    return this.cryptoService.getFiatValue(account.cryptoToken, amount);
  }

  typeLabel(account: Account): string {
    const map: Record<string, string> = {
      CHECKING: 'Checking',
      SAVINGS: 'Savings',
      ESCROW: 'Escrow',
      CRYPTO: 'Crypto',
    };
    return map[account.type] ?? account.type;
  }
}
