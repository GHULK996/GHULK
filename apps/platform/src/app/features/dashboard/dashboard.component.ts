import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { DatePipe, LowerCasePipe, NgClass } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { ChartModule } from 'primeng/chart';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { AccountsService } from '../../core/services/accounts.service';
import { CryptoService } from '../../core/services/crypto.service';
import {
  Account,
  AccountInterestInfo,
  AccountSummary,
  Investment,
  TopUpRequest,
  Transaction,
  TransferRequest,
} from '../../core/models/account.model';

@Component({
  selector: 'app-dashboard',
  imports: [
    DatePipe,
    LowerCasePipe,
    RouterLink,
    FormsModule,
    ButtonModule,
    TagModule,
    SkeletonModule,
    DialogModule,
    SelectModule,
    ChartModule,
    TooltipModule,
    TranslateModule,
  ],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly authService     = inject(AuthService);
  private readonly accountsService = inject(AccountsService);
  private readonly messageService  = inject(MessageService);
  private readonly confirmService  = inject(ConfirmationService);
  private readonly translate       = inject(TranslateService);
  readonly cryptoService           = inject(CryptoService);

  readonly user           = this.authService.currentUser;
  readonly summary        = signal<AccountSummary | null>(null);
  readonly loading        = signal(true);

  // Data
  readonly accounts           = signal<Account[]>([]);
  readonly investments        = signal<Investment[]>([]);
  readonly recentTransactions = signal<Transaction[]>([]);
  readonly topUpRequests      = signal<TopUpRequest[]>([]);
  readonly transferRequests   = signal<TransferRequest[]>([]);
  readonly interestInfos      = signal<AccountInterestInfo[]>([]);

  // Accept investment dialog
  readonly acceptDialogVisible = signal(false);
  readonly acceptDialogLoading = signal(false);
  readonly selectedInvestment  = signal<Investment | null>(null);
  readonly selectedAccountId   = signal<string | null>(null);

  readonly accountOptions = computed(() =>
    this.accounts()
      .filter(a => a.isActive)
      .map(a => ({ label: `${a.name} (${this.formatBalance(a.balance, a.currency)})`, value: a.id }))
  );

  // ─── Computed data ────────────────────────────────────────────────────────

  readonly offeredInvestments = computed(() =>
    this.investments().filter(i => i.status === 'OFFERED')
  );
  readonly activeInvestments = computed(() =>
    this.investments().filter(i => i.status === 'ACTIVE')
  );
  readonly completedInvestments = computed(() =>
    this.investments().filter(i => i.status === 'COMPLETED')
  );

  readonly activeAccounts = computed(() =>
    this.accounts().filter(a => a.isActive)
  );

  // Balances by currency (non-crypto only)
  readonly balancesByCurrency = computed(() => {
    const map = new Map<string, number>();
    for (const a of this.activeAccounts()) {
      if (a.type !== 'CRYPTO') {
        map.set(a.currency, (map.get(a.currency) ?? 0) + a.balance);
      }
    }
    return Array.from(map.entries()).map(([currency, balance]) => ({ currency, balance }));
  });

  // Crypto balances by token
  readonly cryptoBalances = computed(() => {
    const map = new Map<string, number>();
    for (const a of this.activeAccounts()) {
      if (a.type === 'CRYPTO' && a.cryptoToken) {
        map.set(a.cryptoToken, (map.get(a.cryptoToken) ?? 0) + a.balance);
      }
    }
    return Array.from(map.entries()).map(([token, balance]) => ({ token, balance }));
  });

  // Total fiat equivalent of crypto holdings
  readonly cryptoTotalFiat = computed(() => {
    let total = 0;
    for (const { token, balance } of this.cryptoBalances()) {
      const fiat = this.cryptoService.getFiatValue(token as any, balance);
      if (fiat !== null) total += fiat;
    }
    return total;
  });

  // Grand total (fiat + crypto equivalent)
  readonly grandTotal = computed(() => {
    const fiatTotal = this.balancesByCurrency().reduce((s, e) => s + e.balance, 0);
    return fiatTotal + this.cryptoTotalFiat();
  });

  // Transaction stats (last 30 days) — convert crypto to fiat for aggregation
  readonly txStats = computed(() => {
    const txs = this.recentTransactions();
    const toFiat = (t: Transaction): number => {
      if (t.cryptoToken) {
        return this.cryptoService.getFiatValue(t.cryptoToken, t.amount) ?? 0;
      }
      return t.amount;
    };
    const deposits = txs.filter(t => t.type === 'DEPOSIT');
    const withdrawals = txs.filter(t => t.type === 'WITHDRAWAL');
    const transfers = txs.filter(t => t.type === 'TRANSFER');
    const totalIncome = deposits.reduce((s, t) => s + toFiat(t), 0);
    const totalExpenses = withdrawals.reduce((s, t) => s + toFiat(t), 0) + transfers.reduce((s, t) => s + toFiat(t), 0);
    const totalAmount = txs.reduce((s, t) => s + toFiat(t), 0);
    const avgSize = txs.length ? (totalAmount / txs.length) : 0;
    return { total: txs.length, totalIncome, totalExpenses, avgSize, netCashFlow: totalIncome - totalExpenses };
  });

  // Investment stats
  readonly investmentStats = computed(() => {
    const active = this.activeInvestments();
    const completed = this.completedInvestments();
    const totalInvested = active.reduce((s, i) => s + i.amount, 0);
    const totalEarned = completed.reduce((s, i) => s + i.expectedReturn, 0);
    const earningSoFar = active.reduce((s, i) => s + this.earnedSoFar(i), 0);
    return { totalInvested, totalEarned, earningSoFar, activeCount: active.length, completedCount: completed.length };
  });

  // Pending items count
  readonly pendingTopUps = computed(() =>
    this.topUpRequests().filter(r => r.status === 'PENDING').length
  );
  readonly pendingTransfers = computed(() =>
    this.transferRequests().filter(r => r.status === 'PENDING').length
  );

  // Interest stats
  readonly totalDailyInterest = computed(() =>
    this.interestInfos().reduce((s, i) => s + i.dailyEarnings, 0)
  );
  readonly totalMonthlyInterest = computed(() =>
    this.interestInfos().reduce((s, i) => s + i.estimatedMonthlyEarnings, 0)
  );
  readonly totalAccumulatedInterest = computed(() =>
    this.interestInfos().reduce((s, i) => s + i.accumulatedEarnings, 0)
  );

  // Chart data
  readonly profitChartData = computed(() => {
    const txs = this.recentTransactions();
    const monthMap = new Map<string, { income: number; expenses: number }>();

    for (const tx of txs) {
      const d = new Date(tx.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const entry = monthMap.get(key) ?? { income: 0, expenses: 0 };
      const fiatAmount = tx.cryptoToken
        ? (this.cryptoService.getFiatValue(tx.cryptoToken, tx.amount) ?? 0)
        : tx.amount;
      if (tx.type === 'DEPOSIT') {
        entry.income += fiatAmount;
      } else {
        entry.expenses += fiatAmount;
      }
      monthMap.set(key, entry);
    }

    // Ensure at least 3 months shown
    const now = new Date();
    for (let i = 2; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthMap.has(key)) monthMap.set(key, { income: 0, expenses: 0 });
    }

    const sorted = Array.from(monthMap.entries()).sort(([a], [b]) => a.localeCompare(b));
    const labels = sorted.map(([k]) => {
      const [y, m] = k.split('-');
      return new Date(+y, +m - 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    });

    return {
      labels,
      datasets: [
        {
          label: 'Income',
          data: sorted.map(([, v]) => v.income),
          backgroundColor: 'rgba(0, 148, 204, 0.7)',
          borderColor: 'rgba(0, 148, 204, 1)',
          borderWidth: 1,
          borderRadius: 4,
        },
        {
          label: 'Expenses',
          data: sorted.map(([, v]) => v.expenses),
          backgroundColor: 'rgba(185, 28, 28, 0.6)',
          borderColor: 'rgba(185, 28, 28, 1)',
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    };
  });

  readonly profitChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
        labels: { usePointStyle: true, pointStyle: 'circle', padding: 20, font: { size: 11 } },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 } } },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.04)' },
        ticks: { font: { size: 11 }, callback: (v: number) => '$' + v.toLocaleString() },
      },
    },
  };

  // Investment progress donut
  readonly investmentDonutData = computed(() => {
    const stats = this.investmentStats();
    if (stats.activeCount === 0 && stats.completedCount === 0) return null;
    return {
      labels: ['Active', 'Completed', 'Offered', 'Declined'],
      datasets: [{
        data: [
          this.activeInvestments().length,
          this.completedInvestments().length,
          this.offeredInvestments().length,
          this.investments().filter(i => i.status === 'DECLINED').length,
        ],
        backgroundColor: ['#0094cc', '#15803D', '#B45309', '#B91C1C'],
        borderWidth: 0,
      }],
    };
  });

  readonly donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '70%',
    plugins: {
      legend: {
        display: true,
        position: 'bottom' as const,
        labels: { usePointStyle: true, pointStyle: 'circle', padding: 12, font: { size: 11 } },
      },
    },
  };

  ngOnInit(): void {
    this.cryptoService.startPolling(this.authService.currentUser()?.preferredCurrency ?? 'USD');
    forkJoin([
      this.accountsService.getSummary(),
      this.accountsService.getAccounts(),
      this.accountsService.getMyInvestments(),
      this.accountsService.getRecentTransactions(20),
      this.accountsService.getMyTopUpRequests(),
      this.accountsService.getMyTransferRequests(),
      this.accountsService.getMyInterestInfo(),
    ]).subscribe({
      next: ([summary, accounts, investments, recentTxs, topUps, transfers, interestInfos]) => {
        this.summary.set(summary);
        this.accounts.set(accounts);
        this.investments.set(investments);
        this.recentTransactions.set(recentTxs);
        this.topUpRequests.set(topUps);
        this.transferRequests.set(transfers);
        this.interestInfos.set(interestInfos);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  ngOnDestroy(): void {
    this.cryptoService.stopPolling();
  }

  // ─── Investment actions ────────────────────────────────────────────────────

  openAcceptDialog(inv: Investment): void {
    this.selectedInvestment.set(inv);
    this.selectedAccountId.set(null);
    this.acceptDialogVisible.set(true);
  }

  confirmAccept(): void {
    const inv = this.selectedInvestment();
    const accountId = this.selectedAccountId();
    if (!inv || !accountId) return;

    this.acceptDialogLoading.set(true);
    this.accountsService.acceptInvestment(inv.id, accountId).subscribe({
      next: (updated) => {
        this.investments.update(list => list.map(i => i.id === updated.id ? updated : i));
        this.acceptDialogVisible.set(false);
        this.acceptDialogLoading.set(false);
        this.messageService.add({ severity: 'success', summary: 'Investment accepted', detail: 'Funds have been frozen. You will receive returns at maturity.', life: 4000 });
        this.accountsService.getAccounts().subscribe(accs => this.accounts.set(accs));
        this.accountsService.getSummary().subscribe(s => this.summary.set(s));
      },
      error: (err) => {
        this.acceptDialogLoading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to accept investment.', life: 4000 });
      },
    });
  }

  declineInvestment(inv: Investment): void {
    this.confirmService.confirm({
      message: `Decline this investment opportunity of ${this.formatBalance(inv.amount, 'USD')}?`,
      header: 'Decline Investment',
      icon: 'pi pi-times-circle',
      acceptLabel: 'Decline',
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.accountsService.declineInvestment(inv.id).subscribe({
          next: (updated) => {
            this.investments.update(list => list.map(i => i.id === updated.id ? updated : i));
            this.messageService.add({ severity: 'info', summary: 'Declined', detail: 'Investment opportunity declined.', life: 3000 });
          },
        });
      },
    });
  }

  // ─── Investment progress helpers ───────────────────────────────────────────

  daysElapsed(inv: Investment): number {
    if (!inv.acceptedAt) return 0;
    const start = new Date(inv.acceptedAt).getTime();
    return Math.max(0, Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24)));
  }

  daysRemaining(inv: Investment): number {
    return Math.max(0, inv.periodDays - this.daysElapsed(inv));
  }

  progressPercent(inv: Investment): number {
    if (inv.status === 'COMPLETED') return 100;
    const elapsed = this.daysElapsed(inv);
    return Math.min(100, Math.round((elapsed / inv.periodDays) * 100));
  }

  earnedSoFar(inv: Investment): number {
    if (inv.status === 'COMPLETED') return inv.expectedReturn;
    const elapsed = this.daysElapsed(inv);
    const daily = inv.expectedReturn / inv.periodDays;
    return Math.min(inv.expectedReturn, Math.round(daily * elapsed * 100) / 100);
  }

  dailyInterest(inv: Investment): number {
    return Math.round((inv.expectedReturn / inv.periodDays) * 100) / 100;
  }

  // ─── General helpers ───────────────────────────────────────────────────────

  get fullName(): string {
    const u = this.user();
    return u ? `${u.firstName} ${u.lastName}` : '';
  }

  get preferredCurrency(): string {
    return this.authService.currentUser()?.preferredCurrency ?? 'USD';
  }

  formatBalance(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  }

  formatUsd(amount: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  formatRequestAmount(amount: number, cryptoToken: string | null): string {
    if (cryptoToken) {
      return this.cryptoService.formatTokenAmount(amount, cryptoToken as any) + ' ' + cryptoToken;
    }
    return this.formatUsd(amount);
  }

  formatTxAmount(tx: Transaction): string {
    if (tx.cryptoToken) {
      return this.cryptoService.formatTokenAmount(tx.amount, tx.cryptoToken) + ' ' + tx.cryptoToken;
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: tx.accountCurrency || 'USD' }).format(tx.amount);
  }

  txTypeColor(type: string): string {
    if (type === 'DEPOSIT') return 'var(--color-success)';
    if (type === 'WITHDRAWAL') return 'var(--color-danger)';
    return 'var(--color-brand)';
  }

  txTypeBg(type: string): string {
    if (type === 'DEPOSIT') return 'var(--color-success-light)';
    if (type === 'WITHDRAWAL') return 'var(--color-danger-light)';
    return 'var(--color-brand-light)';
  }
}
