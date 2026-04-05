import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { TranslateModule } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { AccountsService } from '../../../../core/services/accounts.service';
import { CryptoService } from '../../../../core/services/crypto.service';
import { AuthService } from '../../../../core/services/auth.service';
import { TransferRequest, TransferRequestStatus, TransferType, CryptoToken } from '../../../../core/models/account.model';

type FilterStatus = 'ALL' | TransferRequestStatus;

@Component({
  selector: 'app-transfer-requests',
  imports: [DatePipe, FormsModule, ButtonModule, MessageModule, SkeletonModule, InputTextModule, DialogModule, TranslateModule],
  templateUrl: './transfer-requests.component.html',
})
export class TransferRequestsComponent implements OnInit, OnDestroy {
  private readonly accountsService = inject(AccountsService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  readonly cryptoService = inject(CryptoService);
  private readonly authService = inject(AuthService);

  get preferredCurrency(): string {
    return this.authService.currentUser()?.preferredCurrency ?? 'USD';
  }

  requests = signal<TransferRequest[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  actionLoading = signal<string | null>(null);
  filterStatus = signal<FilterStatus>('ALL');
  rejectDialogVisible = signal(false);
  rejectReason = signal('');
  rejectTarget = signal<TransferRequest | null>(null);

  pendingCount = computed(() => this.requests().filter(r => r.status === 'PENDING').length);

  filtered = computed(() => {
    const status = this.filterStatus();
    if (status === 'ALL') return this.requests();
    return this.requests().filter(r => r.status === status);
  });

  readonly filters: { label: string; value: FilterStatus }[] = [
    { label: 'All', value: 'ALL' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Approved', value: 'APPROVED' },
    { label: 'Rejected', value: 'REJECTED' },
  ];

  ngOnInit(): void {
    this.cryptoService.startPolling(this.preferredCurrency);
    this.load();
  }

  ngOnDestroy(): void {
    this.cryptoService.stopPolling();
  }

  load(): void {
    this.loading.set(true);
    this.accountsService.adminGetTransferRequests().subscribe({
      next: (list) => {
        this.requests.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('admin.transfers.loadError');
        this.loading.set(false);
      },
    });
  }

  approve(req: TransferRequest): void {
    this.confirmationService.confirm({
      message: `Approve ${this.transferTypeLabel(req.type)} of ${this.formatAmount(req.amount, req.cryptoToken)} from ${req.userFirstName} ${req.userLastName}?`,
      header: 'Approve Transfer',
      icon: 'pi pi-check-circle',
      accept: () => {
        this.actionLoading.set(req.id + '-approve');
        this.accountsService.adminApproveTransfer(req.id).subscribe({
          next: (updated) => {
            this.requests.update(list => list.map(r => r.id === updated.id ? updated : r));
            this.actionLoading.set(null);
            this.messageService.add({ severity: 'success', summary: 'Approved', detail: 'Transfer approved and funds deducted.' });
          },
          error: (err) => {
            this.actionLoading.set(null);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to approve.' });
          },
        });
      },
    });
  }

  reject(req: TransferRequest): void {
    this.rejectTarget.set(req);
    this.rejectReason.set('');
    this.rejectDialogVisible.set(true);
  }

  confirmReject(): void {
    const req = this.rejectTarget();
    if (!req) return;
    this.actionLoading.set(req.id + '-reject');
    this.accountsService.adminRejectTransfer(req.id, this.rejectReason().trim() || undefined).subscribe({
      next: (updated) => {
        this.requests.update(list => list.map(r => r.id === updated.id ? updated : r));
        this.actionLoading.set(null);
        this.rejectDialogVisible.set(false);
        this.messageService.add({ severity: 'info', summary: 'Rejected', detail: 'Transfer request rejected.' });
      },
      error: (err) => {
        this.actionLoading.set(null);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to reject.' });
      },
    });
  }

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

  destinationLabel(req: TransferRequest): string {
    if (req.type === 'INTERNAL') return req.toAccountName ?? '—';
    if (req.type === 'EXTERNAL_BANK') return req.beneficiaryName ?? '—';
    if (req.walletAddress) {
      return req.walletAddress.length > 20
        ? req.walletAddress.slice(0, 8) + '...' + req.walletAddress.slice(-8)
        : req.walletAddress;
    }
    return '—';
  }

  formatAmount(amount: number, cryptoToken?: CryptoToken | null): string {
    if (cryptoToken) {
      return `${this.cryptoService.formatTokenAmount(amount, cryptoToken)} ${cryptoToken}`;
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  getCryptoFiatValue(token: CryptoToken, amount: number): string | null {
    const fiat = this.cryptoService.getFiatValue(token, amount);
    if (fiat == null) return null;
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: this.preferredCurrency }).format(fiat);
  }
}
