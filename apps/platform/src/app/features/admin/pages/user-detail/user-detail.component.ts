import { Component, OnInit, OnDestroy, ViewChild, inject, signal, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageModule } from 'primeng/message';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { AccountsService } from '../../../../core/services/accounts.service';
import { AdminService, UpdateUserPayload } from '../../../../core/services/admin.service';
import { SettingsService } from '../../../../core/services/settings.service';
import { CryptoService } from '../../../../core/services/crypto.service';
import { AuthService } from '../../../../core/services/auth.service';
import { AccountFormComponent } from '../../../../shared/components/account-form/account-form.component';
import { TransactionFormComponent } from '../../../../shared/components/transaction-form/transaction-form.component';
import { User, UserStatus } from '../../../../core/models/user.model';
import { PlatformSettings, UpdateSettingsPayload } from '../../../../core/models/settings.model';
import {
  Account,
  AccountSummary,
  AccountType,
  CryptoToken,
  CreateAccountPayload,
  CreateInterestRulePayload,
  CreateInvestmentPayload,
  CreateTransactionPayload,
  InterestRule,
  Investment,
  InvestmentStatus,
  TopUpRequest,
  Transaction,
  TransferRequest,
  TransferType,
  UpdateAccountPayload,
  ACCOUNT_TYPE_OPTIONS,
} from '../../../../core/models/account.model';

@Component({
  selector: 'app-user-detail',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    ButtonModule,
    TagModule,
    SkeletonModule,
    MessageModule,
    InputNumberModule,
    InputTextModule,
    DialogModule,
    SelectModule,
    CheckboxModule,
    TranslateModule,
    AccountFormComponent,
    TransactionFormComponent,
  ],
  templateUrl: './user-detail.component.html',
})
export class UserDetailComponent implements OnInit, OnDestroy {
  readonly id = input.required<string>();

  @ViewChild('txForm') txFormRef!: TransactionFormComponent;

  private readonly accountsService = inject(AccountsService);
  private readonly adminService    = inject(AdminService);
  private readonly settingsService = inject(SettingsService);
  readonly cryptoService           = inject(CryptoService);
  private readonly authService     = inject(AuthService);
  private readonly confirmService  = inject(ConfirmationService);
  private readonly messageService  = inject(MessageService);
  private readonly translate       = inject(TranslateService);

  readonly user     = signal<User | null>(null);
  readonly accounts = signal<Account[]>([]);
  readonly summary  = signal<AccountSummary | null>(null);
  readonly loading  = signal(true);
  readonly error    = signal<string | null>(null);

  readonly actionLoading = signal<string | null>(null);

  // Transactions panel
  readonly selectedAccount  = signal<Account | null>(null);
  readonly transactions     = signal<Transaction[]>([]);
  readonly txPanelLoading   = signal(false);
  readonly txLoading        = signal(false);
  readonly txPage           = signal(1);
  readonly txTotal          = signal(0);
  readonly txLimit          = 20;

  // Shared account form (create + edit)
  readonly accountFormVisible = signal(false);
  readonly accountFormLoading = signal(false);
  readonly accountFormAccount = signal<Account | null>(null);

  // Admin top-up dialog (replaces set balance)
  readonly topUpDialogVisible = signal(false);
  readonly topUpDialogLoading = signal(false);
  readonly topUpAccount       = signal<Account | null>(null);
  readonly topUpAmount        = signal<number | null>(null);
  readonly topUpNote          = signal('');

  // Top-up requests
  readonly topUpRequests     = signal<TopUpRequest[]>([]);
  readonly topUpLoading      = signal(false);
  readonly topUpActionLoading = signal<string | null>(null);

  // Transfer requests
  readonly transferRequests     = signal<TransferRequest[]>([]);
  readonly transferLoading      = signal(false);
  readonly transferActionLoading = signal<string | null>(null);
  readonly rejectTransferDialogVisible = signal(false);
  readonly rejectTransferReason  = signal('');
  readonly rejectTransferTarget  = signal<TransferRequest | null>(null);

  // Edit Profile dialog
  readonly editProfileVisible = signal(false);
  readonly editProfileLoading = signal(false);
  readonly editUsername    = signal('');
  readonly editFirstName   = signal('');
  readonly editLastName    = signal('');
  readonly editEmail       = signal('');
  readonly editPassword    = signal('');
  readonly editPasskey     = signal('');
  readonly passkeyChanged  = signal(false);
  readonly editStatus      = signal<string>('ACTIVE');

  readonly statusOptions = [
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Rejected', value: 'REJECTED' },
  ];

  // Investments
  get activeInvestmentCount(): number {
    return this.investmentsList().filter(i => i.status === 'ACTIVE').length;
  }
  readonly investmentsList      = signal<Investment[]>([]);
  readonly investmentsLoading   = signal(false);
  readonly investmentActionLoading = signal<string | null>(null);
  readonly createInvestmentVisible = signal(false);
  readonly createInvestmentLoading = signal(false);
  readonly invAmount       = signal<number | null>(null);
  readonly invPeriodDays   = signal<number | null>(null);
  readonly invRoiPercent   = signal<number | null>(null);
  readonly invTitle        = signal('');
  readonly invDescription  = signal('');

  // Interest rules
  readonly interestRules        = signal<InterestRule[]>([]);
  readonly interestLoading      = signal(false);
  readonly interestActionLoading = signal<string | null>(null);
  readonly createInterestVisible = signal(false);
  readonly createInterestLoading = signal(false);
  readonly editInterestRule      = signal<InterestRule | null>(null);
  readonly irAccountId      = signal<string | null>(null);
  readonly irMonthlyRate    = signal<number | null>(null);
  readonly irIsActive       = signal(true);

  // Tab navigation
  readonly activeTab = signal<string>('accounts');

  // Platform settings (for Payment Details tab)
  readonly settings       = signal<PlatformSettings | null>(null);
  readonly settingsLoading = signal(false);
  readonly settingsSaving  = signal(false);
  readonly editSettings    = signal<UpdateSettingsPayload>({});

  ngOnInit(): void {
    this.cryptoService.startPolling(this.preferredCurrency);
    this.load();
  }

  ngOnDestroy(): void {
    this.cryptoService.stopPolling();
  }

  get preferredCurrency(): string {
    return this.authService.currentUser()?.preferredCurrency ?? 'USD';
  }

  // ─── Load ─────────────────────────────────────────────────────────────────────

  private load(): void {
    this.loading.set(true);
    forkJoin([
      this.accountsService.adminGetUser(this.id()),
      this.accountsService.adminGetAccounts(this.id()),
      this.accountsService.adminGetSummary(this.id()),
    ]).subscribe({
      next: ([user, accounts, summary]) => {
        this.user.set(user);
        this.accounts.set(accounts);
        this.summary.set(summary);
        this.loading.set(false);
        this.loadTopUpRequests();
        this.loadTransferRequests();
        this.loadInvestments();
        this.loadInterestRules();
        this.loadSettings();
      },
      error: () => {
        this.error.set(this.translate.instant('errors.loadUsersFailed'));
        this.loading.set(false);
      },
    });
  }

  loadTopUpRequests(): void {
    this.topUpLoading.set(true);
    this.accountsService.adminGetTopUpRequestsByUser(this.id()).subscribe({
      next: (list) => {
        this.topUpRequests.set(list);
        this.topUpLoading.set(false);
      },
      error: () => this.topUpLoading.set(false),
    });
  }

  private settingsToPayload(s: PlatformSettings): UpdateSettingsPayload {
    return {
      topUpMinAmount: s.topUpMinAmount,
      cryptoWalletAddress: s.cryptoWalletAddress ?? undefined,
      bankIban: s.bankIban ?? undefined,
      bankBic: s.bankBic ?? undefined,
      bankBeneficiaryName: s.bankBeneficiaryName ?? undefined,
      bankReference: s.bankReference ?? undefined,
      bankName: s.bankName ?? undefined,
      bankAddress: s.bankAddress ?? undefined,
      clientAddress: s.clientAddress ?? undefined,
    };
  }

  loadSettings(): void {
    this.settingsLoading.set(true);
    this.settingsService.getSettings().subscribe({
      next: (s) => {
        this.settings.set(s);
        this.editSettings.set(this.settingsToPayload(s));
        this.settingsLoading.set(false);
      },
      error: () => this.settingsLoading.set(false),
    });
  }

  saveSettings(): void {
    this.settingsSaving.set(true);
    this.settingsService.updateSettings(this.editSettings()).subscribe({
      next: (s) => {
        this.settings.set(s);
        this.editSettings.set(this.settingsToPayload(s));
        this.settingsSaving.set(false);
        this.messageService.add({ severity: 'success', summary: 'Settings saved', life: 3000 });
      },
      error: () => {
        this.settingsSaving.set(false);
        this.messageService.add({ severity: 'error', summary: 'Failed to save settings', life: 3000 });
      },
    });
  }

  updateSettingsField(field: keyof UpdateSettingsPayload, value: string | number | undefined): void {
    this.editSettings.update(s => ({ ...s, [field]: value || undefined }));
  }

  private reloadAccounts(): void {
    forkJoin([
      this.accountsService.adminGetAccounts(this.id()),
      this.accountsService.adminGetSummary(this.id()),
    ]).subscribe({
      next: ([accounts, summary]) => {
        this.accounts.set(accounts);
        this.summary.set(summary);
      },
    });
  }

  // ─── Account form (create / edit) ─────────────────────────────────────────────

  openCreateDialog(): void {
    this.accountFormAccount.set(null);
    this.accountFormVisible.set(true);
  }

  openEditDialog(account: Account): void {
    this.accountFormAccount.set(account);
    this.accountFormVisible.set(true);
  }

  submitAccountForm(payload: CreateAccountPayload | UpdateAccountPayload): void {
    const editing = this.accountFormAccount();
    this.accountFormLoading.set(true);

    const req$ = editing
      ? this.accountsService.adminUpdateAccount(editing.id, payload as UpdateAccountPayload)
      : this.accountsService.adminCreateAccount(this.id(), payload as CreateAccountPayload);

    req$.subscribe({
      next: (result) => {
        if (editing) {
          this.accounts.update((list) => list.map((a) => (a.id === editing.id ? result : a)));
          this.messageService.add({ severity: 'success', summary: this.translate.instant('accounts.toastUpdated'), life: 3000 });
        } else {
          this.accounts.update((list) => [result, ...list]);
          this.messageService.add({ severity: 'success', summary: this.translate.instant('accounts.toastCreated'), life: 3000 });
          this.reloadAccounts();
        }
        this.accountFormVisible.set(false);
        this.accountFormLoading.set(false);
      },
      error: () => {
        this.accountFormLoading.set(false);
        const key = editing ? 'accounts.errors.updateFailed' : 'accounts.errors.createFailed';
        this.messageService.add({ severity: 'error', summary: this.translate.instant(key), life: 3000 });
      },
    });
  }

  // ─── Admin Top-Up (replaces Set Balance) ────────────────────────────────────

  openTopUpDialog(account: Account): void {
    this.topUpAccount.set(account);
    this.topUpAmount.set(null);
    this.topUpNote.set('');
    this.topUpDialogVisible.set(true);
  }

  submitTopUp(): void {
    const account = this.topUpAccount();
    const amount = this.topUpAmount();
    if (!account || !amount || amount <= 0) return;

    this.topUpDialogLoading.set(true);
    const payload: CreateTransactionPayload = {
      type: 'DEPOSIT',
      amount,
      description: this.topUpNote() || undefined,
    };

    this.accountsService.adminAddTransaction(account.id, payload).subscribe({
      next: (tx) => {
        this.accounts.update((list) =>
          list.map((a) => a.id === account.id ? { ...a, balance: a.balance + amount } : a)
        );
        if (this.selectedAccount()?.id === account.id) {
          this.selectedAccount.update((a) => a ? { ...a, balance: a.balance + amount } : a);
          this.transactions.update((list) => [tx, ...list]);
        }
        this.topUpDialogVisible.set(false);
        this.topUpDialogLoading.set(false);
        const amountStr = account.cryptoToken
          ? `${this.cryptoService.formatTokenAmount(amount, account.cryptoToken)} ${account.cryptoToken}`
          : this.formatBalance(amount, account.currency);
        this.messageService.add({
          severity: 'success',
          summary: 'Top-up successful',
          detail: `Deposited ${amountStr} to ${account.name}`,
          life: 3000,
        });
        this.reloadAccounts();
      },
      error: (err) => {
        this.topUpDialogLoading.set(false);
        this.messageService.add({
          severity: 'error',
          summary: 'Top-up failed',
          detail: err?.error?.message ?? 'Failed to process top-up.',
          life: 4000,
        });
      },
    });
  }

  // ─── Priority / toggle / delete ───────────────────────────────────────────────

  setPriority(account: Account): void {
    this.actionLoading.set(account.id + '-priority');
    this.accountsService.adminSetPriority(account.id).subscribe({
      next: () => {
        this.accounts.update((list) => list.map((a) => ({ ...a, isPriority: a.id === account.id })));
        this.actionLoading.set(null);
        this.messageService.add({ severity: 'success', summary: this.translate.instant('accounts.toastPrioritySet'), life: 3000 });
        this.reloadAccounts();
      },
      error: () => this.actionLoading.set(null),
    });
  }

  toggleActive(account: Account): void {
    this.actionLoading.set(account.id + '-toggle');
    this.accountsService.adminToggleActive(account.id).subscribe({
      next: (updated) => {
        this.accounts.update((list) => list.map((a) => (a.id === account.id ? updated : a)));
        this.actionLoading.set(null);
        this.messageService.add({ severity: 'success', summary: this.translate.instant('accounts.toastStatusToggled'), life: 3000 });
        this.reloadAccounts();
      },
      error: () => this.actionLoading.set(null),
    });
  }

  deleteAccount(account: Account): void {
    this.confirmService.confirm({
      message: this.translate.instant('accounts.deleteConfirmMessage', { name: account.name }),
      header: this.translate.instant('accounts.deleteConfirmHeader'),
      icon: 'pi pi-trash',
      acceptLabel: this.translate.instant('accounts.deleteConfirmAccept'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.actionLoading.set(account.id + '-delete');
        this.accountsService.adminDeleteAccount(account.id).subscribe({
          next: () => {
            this.accounts.update((list) => list.filter((a) => a.id !== account.id));
            if (this.selectedAccount()?.id === account.id) this.selectedAccount.set(null);
            this.actionLoading.set(null);
            this.messageService.add({ severity: 'success', summary: this.translate.instant('accounts.toastDeleted'), life: 3000 });
            this.reloadAccounts();
          },
          error: () => this.actionLoading.set(null),
        });
      },
    });
  }

  // ─── Transactions panel ───────────────────────────────────────────────────────

  viewTransactions(account: Account): void {
    this.selectedAccount.set(account);
    this.transactions.set([]);
    this.txPage.set(1);
    this.loadTransactions();
  }

  loadTransactions(page = 1): void {
    const account = this.selectedAccount();
    if (!account) return;
    this.txPanelLoading.set(true);
    this.txPage.set(page);
    this.accountsService.adminGetTransactions(account.id, page, this.txLimit).subscribe({
      next: (res) => {
        this.transactions.set(res.data);
        this.txTotal.set(res.total);
        this.txPanelLoading.set(false);
      },
      error: () => this.txPanelLoading.set(false),
    });
  }

  get txTotalPages(): number {
    return Math.ceil(this.txTotal() / this.txLimit);
  }

  closeTransactions(): void {
    this.selectedAccount.set(null);
    this.transactions.set([]);
  }

  openTxDialog(): void {
    this.txFormRef.open();
  }

  submitTransaction(payload: CreateTransactionPayload): void {
    const account = this.selectedAccount();
    if (!account) return;
    this.txLoading.set(true);
    this.accountsService.adminAddTransaction(account.id, payload).subscribe({
      next: (tx) => {
        this.transactions.update((list) => [tx, ...list]);
        const delta = payload.type === 'DEPOSIT' ? payload.amount : -payload.amount;
        this.accounts.update((list) =>
          list.map((a) => a.id === account.id ? { ...a, balance: a.balance + delta } : a)
        );
        if (this.selectedAccount()?.id === account.id) {
          this.selectedAccount.update((a) => a ? { ...a, balance: a.balance + delta } : a);
        }
        this.txFormRef.visible.set(false);
        this.txLoading.set(false);
        this.messageService.add({ severity: 'success', summary: this.translate.instant('accounts.toastTransactionAdded'), life: 3000 });
        this.reloadAccounts();
      },
      error: (err) => {
        this.txLoading.set(false);
        const msg = err?.error?.message ?? this.translate.instant('accounts.errors.insufficientFunds');
        this.messageService.add({ severity: 'error', summary: msg, life: 4000 });
      },
    });
  }

  // ─── Top-Up Request actions ───────────────────────────────────────────────────

  approveTopUp(req: TopUpRequest): void {
    const amountStr = this.formatRequestAmount(req.amount, req.cryptoToken);
    this.confirmService.confirm({
      message: `Approve top-up of ${amountStr} for account "${req.accountName}"?`,
      header: 'Approve Top-Up',
      icon: 'pi pi-check-circle',
      acceptLabel: 'Approve',
      rejectLabel: this.translate.instant('common.cancel'),
      accept: () => {
        this.topUpActionLoading.set(req.id + '-approve');
        this.accountsService.adminApproveTopUp(req.id).subscribe({
          next: (updated) => {
            this.topUpRequests.update(list => list.map(r => r.id === updated.id ? updated : r));
            this.topUpActionLoading.set(null);
            this.reloadAccounts();
            this.messageService.add({ severity: 'success', summary: 'Approved', detail: 'Top-up approved and funds credited.', life: 3000 });
          },
          error: (err) => {
            this.topUpActionLoading.set(null);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to approve.', life: 3000 });
          },
        });
      },
    });
  }

  rejectTopUp(req: TopUpRequest): void {
    const amountStr = this.formatRequestAmount(req.amount, req.cryptoToken);
    this.confirmService.confirm({
      message: `Reject this top-up request of ${amountStr}?`,
      header: 'Reject Top-Up',
      icon: 'pi pi-times-circle',
      acceptLabel: 'Reject',
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.topUpActionLoading.set(req.id + '-reject');
        this.accountsService.adminRejectTopUp(req.id).subscribe({
          next: (updated) => {
            this.topUpRequests.update(list => list.map(r => r.id === updated.id ? updated : r));
            this.topUpActionLoading.set(null);
            this.messageService.add({ severity: 'info', summary: 'Rejected', detail: 'Request rejected.', life: 3000 });
          },
          error: (err) => {
            this.topUpActionLoading.set(null);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to reject.', life: 3000 });
          },
        });
      },
    });
  }

  topUpStatusClass(status: string): string {
    if (status === 'APPROVED') return 'active';
    if (status === 'REJECTED') return 'rejected';
    return 'pending';
  }

  // ─── Transfer Request actions ─────────────────────────────────────────────────

  loadTransferRequests(): void {
    this.transferLoading.set(true);
    this.accountsService.adminGetTransferRequestsByUser(this.id()).subscribe({
      next: (list) => {
        this.transferRequests.set(list);
        this.transferLoading.set(false);
      },
      error: () => this.transferLoading.set(false),
    });
  }

  approveTransfer(req: TransferRequest): void {
    const amountStr = this.formatRequestAmount(req.amount, req.cryptoToken);
    this.confirmService.confirm({
      message: `Approve ${this.transferTypeLabel(req.type)} of ${amountStr} from account "${req.accountName}"?`,
      header: 'Approve Transfer',
      icon: 'pi pi-check-circle',
      acceptLabel: 'Approve',
      rejectLabel: this.translate.instant('common.cancel'),
      accept: () => {
        this.transferActionLoading.set(req.id + '-approve');
        this.accountsService.adminApproveTransfer(req.id).subscribe({
          next: (updated) => {
            this.transferRequests.update(list => list.map(r => r.id === updated.id ? updated : r));
            this.transferActionLoading.set(null);
            this.reloadAccounts();
            this.messageService.add({ severity: 'success', summary: 'Approved', detail: 'Transfer approved and funds deducted.', life: 3000 });
          },
          error: (err) => {
            this.transferActionLoading.set(null);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to approve.', life: 3000 });
          },
        });
      },
    });
  }

  rejectTransfer(req: TransferRequest): void {
    this.rejectTransferTarget.set(req);
    this.rejectTransferReason.set('');
    this.rejectTransferDialogVisible.set(true);
  }

  confirmRejectTransfer(): void {
    const req = this.rejectTransferTarget();
    if (!req) return;
    this.transferActionLoading.set(req.id + '-reject');
    this.accountsService.adminRejectTransfer(req.id, this.rejectTransferReason().trim() || undefined).subscribe({
      next: (updated) => {
        this.transferRequests.update(list => list.map(r => r.id === updated.id ? updated : r));
        this.transferActionLoading.set(null);
        this.rejectTransferDialogVisible.set(false);
        this.messageService.add({ severity: 'info', summary: 'Rejected', detail: 'Transfer request rejected.', life: 3000 });
      },
      error: (err) => {
        this.transferActionLoading.set(null);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to reject.', life: 3000 });
      },
    });
  }

  transferTypeLabel(type: TransferType): string {
    const map: Record<TransferType, string> = {
      EXTERNAL_BANK: 'Bank Transfer',
      EXTERNAL_CRYPTO: 'Crypto Transfer',
      INTERNAL: 'Internal Transfer',
    };
    return map[type] ?? type;
  }

  transferDestination(req: TransferRequest): string {
    if (req.type === 'INTERNAL') return req.toAccountName ?? '—';
    if (req.type === 'EXTERNAL_BANK') return req.beneficiaryName ?? '—';
    if (req.walletAddress) {
      return req.walletAddress.length > 20
        ? req.walletAddress.slice(0, 8) + '...' + req.walletAddress.slice(-8)
        : req.walletAddress;
    }
    return '—';
  }

  // ─── Edit Profile dialog ────────────────────────────────────────────────────

  openEditProfile(): void {
    const u = this.user();
    if (!u) return;
    this.editUsername.set(u.username);
    this.editFirstName.set(u.firstName);
    this.editLastName.set(u.lastName);
    this.editEmail.set(u.email);
    this.editPassword.set('');
    this.editPasskey.set(u.passkey ?? '');
    this.passkeyChanged.set(false);
    this.editStatus.set(u.status);
    this.editProfileVisible.set(true);
  }

  generatePasskey(): void {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const array = new Uint8Array(8);
    crypto.getRandomValues(array);
    const passkey = Array.from(array).map(b => chars[b % chars.length]).join('');
    this.editPasskey.set(passkey);
    this.passkeyChanged.set(true);
  }

  saveProfile(): void {
    const payload: UpdateUserPayload = {
      username: this.editUsername(),
      firstName: this.editFirstName(),
      lastName: this.editLastName(),
      email: this.editEmail(),
      status: this.editStatus() as 'PENDING' | 'ACTIVE' | 'REJECTED',
    };
    if (this.editPassword().trim()) {
      payload.password = this.editPassword();
    }
    if (this.passkeyChanged()) {
      payload.newPasskey = this.editPasskey();
    }

    this.editProfileLoading.set(true);
    this.adminService.updateUser(this.id(), payload).subscribe({
      next: (updated) => {
        this.user.set(updated);
        this.editProfileVisible.set(false);
        this.editProfileLoading.set(false);
        this.messageService.add({ severity: 'success', summary: 'Profile updated', life: 3000 });
      },
      error: (err) => {
        this.editProfileLoading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to update profile.', life: 3000 });
      },
    });
  }

  // ─── Investment methods ──────────────────────────────────────────────────────

  loadInvestments(): void {
    this.investmentsLoading.set(true);
    this.accountsService.adminGetInvestmentsByUser(this.id()).subscribe({
      next: (list) => {
        this.investmentsList.set(list);
        this.investmentsLoading.set(false);
      },
      error: () => this.investmentsLoading.set(false),
    });
  }

  openCreateInvestment(): void {
    this.invAmount.set(null);
    this.invPeriodDays.set(null);
    this.invRoiPercent.set(null);
    this.invTitle.set('');
    this.invDescription.set('');
    this.createInvestmentVisible.set(true);
  }

  get invExpectedReturn(): number {
    const amount = this.invAmount();
    const roi = this.invRoiPercent();
    if (!amount || !roi) return 0;
    return Math.round(amount * (roi / 100) * 100) / 100;
  }

  submitInvestment(): void {
    const amount = this.invAmount();
    const period = this.invPeriodDays();
    const roi = this.invRoiPercent();
    if (!amount || !period || !roi) return;

    const payload: CreateInvestmentPayload = {
      amount,
      periodDays: period,
      roiPercentage: roi,
      title: this.invTitle() || undefined,
      description: this.invDescription() || undefined,
    };

    this.createInvestmentLoading.set(true);
    this.accountsService.adminCreateInvestment(this.id(), payload).subscribe({
      next: (inv) => {
        this.investmentsList.update(list => [inv, ...list]);
        this.createInvestmentVisible.set(false);
        this.createInvestmentLoading.set(false);
        this.messageService.add({ severity: 'success', summary: 'Investment offer created', life: 3000 });
      },
      error: (err) => {
        this.createInvestmentLoading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to create.', life: 3000 });
      },
    });
  }

  cancelInvestment(inv: Investment): void {
    this.confirmService.confirm({
      message: `Cancel this investment offer of ${this.formatCurrency(inv.amount)}?`,
      header: 'Cancel Investment',
      icon: 'pi pi-times-circle',
      acceptLabel: 'Cancel Offer',
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.investmentActionLoading.set(inv.id + '-cancel');
        this.accountsService.adminCancelInvestment(inv.id).subscribe({
          next: (updated) => {
            this.investmentsList.update(list => list.map(i => i.id === updated.id ? updated : i));
            this.investmentActionLoading.set(null);
            this.messageService.add({ severity: 'info', summary: 'Cancelled', life: 3000 });
          },
          error: () => this.investmentActionLoading.set(null),
        });
      },
    });
  }

  completeInvestment(inv: Investment): void {
    this.confirmService.confirm({
      message: `Complete this investment and return ${this.formatCurrency(inv.amount + inv.expectedReturn)} (principal + return) to the user's account?`,
      header: 'Complete Investment',
      icon: 'pi pi-check-circle',
      acceptLabel: 'Complete & Pay Out',
      rejectLabel: this.translate.instant('common.cancel'),
      accept: () => {
        this.investmentActionLoading.set(inv.id + '-complete');
        this.accountsService.adminCompleteInvestment(inv.id).subscribe({
          next: (updated) => {
            this.investmentsList.update(list => list.map(i => i.id === updated.id ? updated : i));
            this.investmentActionLoading.set(null);
            this.reloadAccounts();
            this.messageService.add({ severity: 'success', summary: 'Completed', detail: 'Funds returned to account.', life: 3000 });
          },
          error: (err) => {
            this.investmentActionLoading.set(null);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to complete.', life: 3000 });
          },
        });
      },
    });
  }

  deleteInvestment(inv: Investment): void {
    this.confirmService.confirm({
      message: 'Delete this investment record permanently?',
      header: 'Delete Investment',
      icon: 'pi pi-trash',
      acceptLabel: 'Delete',
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.investmentActionLoading.set(inv.id + '-delete');
        this.accountsService.adminDeleteInvestment(inv.id).subscribe({
          next: () => {
            this.investmentsList.update(list => list.filter(i => i.id !== inv.id));
            this.investmentActionLoading.set(null);
            this.messageService.add({ severity: 'success', summary: 'Deleted', life: 3000 });
          },
          error: () => this.investmentActionLoading.set(null),
        });
      },
    });
  }

  investmentStatusClass(status: InvestmentStatus): string {
    if (status === 'ACTIVE') return 'active';
    if (status === 'COMPLETED') return 'active';
    if (status === 'DECLINED' || status === 'CANCELLED') return 'rejected';
    return 'pending';
  }

  investmentStatusLabel(status: InvestmentStatus): string {
    const map: Record<InvestmentStatus, string> = {
      OFFERED: 'Offered',
      ACTIVE: 'Active',
      COMPLETED: 'Completed',
      DECLINED: 'Declined',
      CANCELLED: 'Cancelled',
    };
    return map[status] ?? status;
  }

  investmentProgress(inv: Investment): number {
    if (inv.status === 'COMPLETED') return 100;
    if (!inv.acceptedAt) return 0;
    const start = new Date(inv.acceptedAt).getTime();
    const now = Date.now();
    const elapsed = Math.floor((now - start) / (1000 * 60 * 60 * 24));
    return Math.min(100, Math.round((elapsed / inv.periodDays) * 100));
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  formatBalance(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  }

  formatCryptoBalance(account: Account): string {
    if (!account.cryptoToken) return this.formatBalance(account.balance, account.currency);
    return `${this.cryptoService.formatTokenAmount(account.balance, account.cryptoToken)} ${account.cryptoToken}`;
  }

  getCryptoFiatValue(token: CryptoToken, amount: number): string | null {
    const fiat = this.cryptoService.getFiatValue(token, amount);
    if (fiat == null) return null;
    return this.formatBalance(fiat, this.preferredCurrency);
  }

  formatRequestAmount(amount: number, cryptoToken: CryptoToken | null): string {
    if (cryptoToken) {
      return `${this.cryptoService.formatTokenAmount(amount, cryptoToken)} ${cryptoToken}`;
    }
    return this.formatCurrency(amount);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  typeLabel(type: AccountType): string {
    return ACCOUNT_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;
  }

  statusSeverity(status: UserStatus): 'success' | 'warn' | 'danger' | 'secondary' {
    const map: Record<UserStatus, 'success' | 'warn' | 'danger' | 'secondary'> = {
      ACTIVE: 'success', PENDING: 'warn', REJECTED: 'danger',
    };
    return map[status] ?? 'secondary';
  }

  get userInitials(): string {
    const u = this.user();
    return u ? `${u.firstName[0]}${u.lastName[0]}` : '??';
  }

  get usdTotal(): number {
    return this.accounts().filter(a => a.type !== 'CRYPTO' && a.currency === 'USD').reduce((s, a) => s + a.balance, 0);
  }

  get eurTotal(): number {
    return this.accounts().filter(a => a.type !== 'CRYPTO' && a.currency === 'EUR').reduce((s, a) => s + a.balance, 0);
  }

  get cryptoTotalFiat(): number {
    let total = 0;
    for (const a of this.accounts()) {
      if (a.type === 'CRYPTO' && a.cryptoToken) {
        const fiat = this.cryptoService.getFiatValue(a.cryptoToken, a.balance);
        if (fiat !== null) total += fiat;
      }
    }
    return total;
  }

  // ─── Interest Rule methods ────────────────────────────────────────────────────

  loadInterestRules(): void {
    this.interestLoading.set(true);
    this.accountsService.adminGetInterestRulesByUser(this.id()).subscribe({
      next: (list) => {
        this.interestRules.set(list);
        this.interestLoading.set(false);
      },
      error: () => this.interestLoading.set(false),
    });
  }

  openCreateInterest(): void {
    this.editInterestRule.set(null);
    this.irAccountId.set(null);
    this.irMonthlyRate.set(null);
    this.irIsActive.set(true);
    this.createInterestVisible.set(true);
  }

  openEditInterest(rule: InterestRule): void {
    this.editInterestRule.set(rule);
    this.irAccountId.set(rule.accountId);
    this.irMonthlyRate.set(rule.monthlyRate);
    this.irIsActive.set(rule.isActive);
    this.createInterestVisible.set(true);
  }

  get irIsEdit(): boolean {
    return !!this.editInterestRule();
  }

  get availableAccountsForInterest(): { label: string; value: string }[] {
    const existingIds = new Set(this.interestRules().map(r => r.accountId));
    const editId = this.editInterestRule()?.accountId;
    return this.accounts()
      .filter(a => a.isActive && (!existingIds.has(a.id) || a.id === editId))
      .map(a => ({ label: `${a.name} (${this.typeLabel(a.type as AccountType)} · ${a.currency})`, value: a.id }));
  }

  submitInterestRule(): void {
    const rate = this.irMonthlyRate();
    if (!rate || rate <= 0) return;

    this.createInterestLoading.set(true);

    if (this.irIsEdit) {
      const rule = this.editInterestRule()!;
      this.accountsService.adminUpdateInterestRule(rule.id, {
        monthlyRate: rate,
        isActive: this.irIsActive(),
      }).subscribe({
        next: (updated) => {
          this.interestRules.update(list => list.map(r => r.id === updated.id ? updated : r));
          this.createInterestLoading.set(false);
          this.createInterestVisible.set(false);
          this.messageService.add({ severity: 'success', summary: 'Interest rule updated', life: 3000 });
        },
        error: (err) => {
          this.createInterestLoading.set(false);
          this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to update rule', life: 4000 });
        },
      });
    } else {
      const accountId = this.irAccountId();
      if (!accountId) return;

      this.accountsService.adminCreateInterestRule(this.id(), {
        accountId,
        monthlyRate: rate,
        isActive: this.irIsActive(),
      }).subscribe({
        next: (created) => {
          this.interestRules.update(list => [...list, created]);
          this.createInterestLoading.set(false);
          this.createInterestVisible.set(false);
          this.messageService.add({ severity: 'success', summary: 'Interest rule created', life: 3000 });
        },
        error: (err) => {
          this.createInterestLoading.set(false);
          this.messageService.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Failed to create rule', life: 4000 });
        },
      });
    }
  }

  toggleInterestActive(rule: InterestRule): void {
    this.interestActionLoading.set(rule.id);
    this.accountsService.adminUpdateInterestRule(rule.id, { isActive: !rule.isActive }).subscribe({
      next: (updated) => {
        this.interestRules.update(list => list.map(r => r.id === updated.id ? updated : r));
        this.interestActionLoading.set(null);
        this.messageService.add({ severity: 'success', summary: updated.isActive ? 'Activated' : 'Deactivated', life: 3000 });
      },
      error: () => this.interestActionLoading.set(null),
    });
  }

  deleteInterestRule(rule: InterestRule): void {
    this.confirmService.confirm({
      message: `Delete interest rule for ${rule.accountName}?`,
      header: 'Delete Interest Rule',
      icon: 'pi pi-trash',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.interestActionLoading.set(rule.id);
        this.accountsService.adminDeleteInterestRule(rule.id).subscribe({
          next: () => {
            this.interestRules.update(list => list.filter(r => r.id !== rule.id));
            this.interestActionLoading.set(null);
            this.messageService.add({ severity: 'info', summary: 'Interest rule deleted', life: 3000 });
          },
          error: () => this.interestActionLoading.set(null),
        });
      },
    });
  }
}
