import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { TranslateModule } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { AccountsService } from '../../core/services/accounts.service';
import {
  Account,
  TransferRequest,
  TransferType,
  CreateTransferRequestPayload,
} from '../../core/models/account.model';

type PaymentMethod = 'BANK' | 'CRYPTO';
type ActiveTab = 'external' | 'internal';

@Component({
  selector: 'app-transfers',
  imports: [
    FormsModule, DatePipe, RouterLink,
    ButtonModule, SelectModule, InputNumberModule, InputTextModule,
    TextareaModule, MessageModule, SkeletonModule, TranslateModule,
  ],
  templateUrl: './transfers.component.html',
})
export class TransfersComponent implements OnInit {
  private readonly accountsService = inject(AccountsService);
  private readonly messageService = inject(MessageService);

  // Data
  accounts = signal<Account[]>([]);
  requests = signal<TransferRequest[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  // Tab
  activeTab = signal<ActiveTab>('external');

  // ─── External Transfer form ─────────────────────────────────────────────────
  extAccount = signal<Account | null>(null);
  extAmount = signal<number | null>(null);
  extPaymentMethod = signal<PaymentMethod>('BANK');

  // Bank fields
  extBeneficiaryName = signal('');
  extIban = signal('');
  extBic = signal('');
  extBankName = signal('');

  // Crypto fields
  extWalletAddress = signal('');

  // Shared
  extDescription = signal('');
  extSubmitting = signal(false);

  // ─── Internal Transfer form ─────────────────────────────────────────────────
  intFromAccount = signal<Account | null>(null);
  intToAccount = signal<Account | null>(null);
  intAmount = signal<number | null>(null);
  intDescription = signal('');
  intSubmitting = signal(false);

  // Derived
  activeAccounts = computed(() => this.accounts().filter(a => a.isActive));

  // External transfer: only non-crypto accounts
  extAccountOptions = computed(() =>
    this.activeAccounts()
      .filter(a => a.type !== 'CRYPTO')
      .map(a => ({ label: `${a.name} (${this.formatBalance(a)})`, value: a }))
  );

  // Internal transfer: all active accounts
  activeAccountOptions = computed(() =>
    this.activeAccounts().map(a => ({ label: `${a.name} (${this.formatBalanceLabel(a)})`, value: a }))
  );

  intToAccountOptions = computed(() => {
    const from = this.intFromAccount();
    if (!from) {
      return this.activeAccounts()
        .map(a => ({ label: `${a.name} (${this.formatBalanceLabel(a)})`, value: a }));
    }
    // Crypto: only same token; Non-crypto: only non-crypto
    return this.activeAccounts()
      .filter(a => {
        if (a.id === from.id) return false;
        if (from.type === 'CRYPTO') {
          return a.type === 'CRYPTO' && a.cryptoToken === from.cryptoToken;
        }
        return a.type !== 'CRYPTO';
      })
      .map(a => ({ label: `${a.name} (${this.formatBalanceLabel(a)})`, value: a }));
  });

  isExtBankValid = computed(() => {
    const acc = this.extAccount();
    const amt = this.extAmount();
    return !!(
      acc && amt && amt > 0 && amt <= acc.balance &&
      this.extBeneficiaryName().trim() &&
      this.extIban().trim() &&
      this.extDescription().trim()
    );
  });

  isExtCryptoValid = computed(() => {
    const acc = this.extAccount();
    const amt = this.extAmount();
    return !!(
      acc && amt && amt > 0 && amt <= acc.balance &&
      this.extWalletAddress().trim() &&
      this.extDescription().trim()
    );
  });

  isExtValid = computed(() =>
    this.extPaymentMethod() === 'BANK' ? this.isExtBankValid() : this.isExtCryptoValid()
  );

  isIntValid = computed(() => {
    const from = this.intFromAccount();
    const to = this.intToAccount();
    const amt = this.intAmount();
    return !!(from && to && from.id !== to.id && amt && amt > 0 && amt <= from.balance);
  });

  ngOnInit(): void {
    forkJoin({
      accounts: this.accountsService.getAccounts(),
      requests: this.accountsService.getMyTransferRequests(),
    }).subscribe({
      next: ({ accounts, requests }) => {
        this.accounts.set(accounts);
        this.requests.set(requests);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('transfers.loadError');
        this.loading.set(false);
      },
    });
  }

  // ─── Tab switching ──────────────────────────────────────────────────────────

  setTab(tab: ActiveTab): void {
    this.activeTab.set(tab);
  }

  // ─── External Transfer submit ───────────────────────────────────────────────

  submitExternal(): void {
    const account = this.extAccount();
    if (!account || !this.isExtValid()) return;
    this.extSubmitting.set(true);

    const type: TransferType = this.extPaymentMethod() === 'BANK' ? 'EXTERNAL_BANK' : 'EXTERNAL_CRYPTO';
    const payload: CreateTransferRequestPayload = {
      type,
      amount: this.extAmount()!,
      description: this.extDescription(),
    };

    if (type === 'EXTERNAL_BANK') {
      payload.beneficiaryName = this.extBeneficiaryName();
      payload.iban = this.extIban();
      if (this.extBic().trim()) payload.bic = this.extBic();
      if (this.extBankName().trim()) payload.bankName = this.extBankName();
    } else {
      payload.walletAddress = this.extWalletAddress();
    }

    this.accountsService.createTransferRequest(account.id, payload).subscribe({
      next: (req) => {
        this.requests.update(list => [req, ...list]);
        this.extSubmitting.set(false);
        this.resetExternal();
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Transfer request submitted successfully.',
        });
      },
      error: (err) => {
        this.extSubmitting.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message ?? 'Failed to submit transfer request.',
        });
      },
    });
  }

  // ─── Internal Transfer submit ───────────────────────────────────────────────

  submitInternal(): void {
    const from = this.intFromAccount();
    const to = this.intToAccount();
    if (!from || !to || !this.isIntValid()) return;
    this.intSubmitting.set(true);

    const payload: CreateTransferRequestPayload = {
      type: 'INTERNAL',
      amount: this.intAmount()!,
      description: this.intDescription() || `Transfer to ${to.name}`,
      toAccountId: to.id,
    };

    this.accountsService.createTransferRequest(from.id, payload).subscribe({
      next: (req) => {
        this.requests.update(list => [req, ...list]);
        this.intSubmitting.set(false);
        this.resetInternal();
        // Refresh accounts to get updated balances
        this.accountsService.getAccounts().subscribe(accs => this.accounts.set(accs));
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Internal transfer completed successfully.',
        });
      },
      error: (err) => {
        this.intSubmitting.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message ?? 'Failed to submit transfer request.',
        });
      },
    });
  }

  // ─── Reset ──────────────────────────────────────────────────────────────────

  private resetExternal(): void {
    this.extAccount.set(null);
    this.extAmount.set(null);
    this.extPaymentMethod.set('BANK');
    this.extBeneficiaryName.set('');
    this.extIban.set('');
    this.extBic.set('');
    this.extBankName.set('');
    this.extWalletAddress.set('');
    this.extDescription.set('');
  }

  private resetInternal(): void {
    this.intFromAccount.set(null);
    this.intToAccount.set(null);
    this.intAmount.set(null);
    this.intDescription.set('');
  }

  // ─── Helpers ────────────────────────────────────────────────────────────────

  statusClass(status: string): string {
    if (status === 'APPROVED') return 'active';
    if (status === 'REJECTED') return 'rejected';
    return 'pending';
  }

  transferTypeLabel(type: TransferType): string {
    const map: Record<TransferType, string> = {
      EXTERNAL_BANK: 'Bank Transfer',
      EXTERNAL_CRYPTO: 'Crypto Transfer',
      INTERNAL: 'Internal Transfer',
    };
    return map[type] ?? type;
  }

  formatAmount(amount: number, currency = 'USD'): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  }

  formatBalance(account: Account): string {
    return this.formatAmount(account.balance, account.currency);
  }

  formatBalanceLabel(account: Account): string {
    if (account.type === 'CRYPTO' && account.cryptoToken) {
      return `${account.balance} ${account.cryptoToken}`;
    }
    return this.formatAmount(account.balance, account.currency);
  }
}
