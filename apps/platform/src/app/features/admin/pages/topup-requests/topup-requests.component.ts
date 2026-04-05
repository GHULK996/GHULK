import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { TranslateModule } from '@ngx-translate/core';
import { AccountsService } from '../../../../core/services/accounts.service';
import { CryptoService } from '../../../../core/services/crypto.service';
import { AuthService } from '../../../../core/services/auth.service';
import { TopUpRequest, TopUpRequestStatus, CryptoToken } from '../../../../core/models/account.model';

type FilterStatus = 'ALL' | TopUpRequestStatus;

@Component({
  selector: 'app-topup-requests',
  imports: [DatePipe, ButtonModule, MessageModule, SkeletonModule, TranslateModule],
  templateUrl: './topup-requests.component.html',
})
export class TopupRequestsComponent implements OnInit, OnDestroy {
  private readonly accountsService = inject(AccountsService);
  private readonly messageService = inject(MessageService);
  private readonly confirmationService = inject(ConfirmationService);
  readonly cryptoService = inject(CryptoService);
  private readonly authService = inject(AuthService);

  get preferredCurrency(): string {
    return this.authService.currentUser()?.preferredCurrency ?? 'USD';
  }

  requests = signal<TopUpRequest[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  actionLoading = signal<string | null>(null);
  filterStatus = signal<FilterStatus>('ALL');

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
    this.accountsService.adminGetTopUpRequests().subscribe({
      next: (list) => {
        this.requests.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('admin.topup.loadError');
        this.loading.set(false);
      },
    });
  }

  approve(req: TopUpRequest): void {
    this.confirmationService.confirm({
      message: `Approve top-up of ${this.formatAmount(req.amount, req.cryptoToken)} for ${req.userFirstName} ${req.userLastName}?`,
      header: 'Approve Top-Up',
      icon: 'pi pi-check-circle',
      accept: () => {
        this.actionLoading.set(req.id + '-approve');
        this.accountsService.adminApproveTopUp(req.id).subscribe({
          next: (updated) => {
            this.requests.update(list => list.map(r => r.id === updated.id ? updated : r));
            this.actionLoading.set(null);
            this.messageService.add({ severity: 'success', summary: 'Approved', detail: 'Top-up approved and funds credited.' });
          },
          error: (err) => {
            this.actionLoading.set(null);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to approve.' });
          },
        });
      },
    });
  }

  reject(req: TopUpRequest): void {
    this.confirmationService.confirm({
      message: `Reject this top-up request from ${req.userFirstName} ${req.userLastName}?`,
      header: 'Reject Top-Up',
      icon: 'pi pi-times-circle',
      accept: () => {
        this.actionLoading.set(req.id + '-reject');
        this.accountsService.adminRejectTopUp(req.id).subscribe({
          next: (updated) => {
            this.requests.update(list => list.map(r => r.id === updated.id ? updated : r));
            this.actionLoading.set(null);
            this.messageService.add({ severity: 'info', summary: 'Rejected', detail: 'Request rejected.' });
          },
          error: (err) => {
            this.actionLoading.set(null);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to reject.' });
          },
        });
      },
    });
  }

  statusClass(status: string): string {
    if (status === 'APPROVED') return 'active';
    if (status === 'REJECTED') return 'rejected';
    return 'pending';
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
