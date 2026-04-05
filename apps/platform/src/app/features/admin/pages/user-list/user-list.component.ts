import { Component, OnInit, OnDestroy, signal, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageModule } from 'primeng/message';
import { ConfirmationService, MessageService } from 'primeng/api';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AdminService } from '../../../../core/services/admin.service';
import { User, UserStatus } from '../../../../core/models/user.model';

interface PasskeyReveal {
  userId: string;
  username: string;
  passkey: string;
}

@Component({
  selector: 'app-user-list',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    TagModule,
    SkeletonModule,
    MessageModule,
    TranslateModule,
  ],
  templateUrl: './user-list.component.html',
})
export class UserListComponent implements OnInit, OnDestroy {
  private readonly adminService   = inject(AdminService);
  private readonly confirmService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);
  private readonly translate      = inject(TranslateService);

  readonly users         = signal<User[]>([]);
  readonly loading       = signal(true);
  readonly error         = signal<string | null>(null);
  readonly actionLoading = signal<string | null>(null);
  readonly searchQuery   = signal('');
  readonly statusFilter  = signal<UserStatus | ''>('');
  readonly passkeyReveal = signal<PasskeyReveal | null>(null);

  private readonly search$ = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  readonly statusOptions: { label: string; value: UserStatus | '' }[] = [
    { label: 'All', value: '' },
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Rejected', value: 'REJECTED' },
  ];

  ngOnInit(): void {
    this.search$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$),
    ).subscribe(() => this.load());

    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSearchInput(value: string): void {
    this.searchQuery.set(value);
    this.search$.next(value);
  }

  onStatusChange(value: string): void {
    this.statusFilter.set(value as UserStatus | '');
    this.load();
  }

  deleteUser(user: User): void {
    this.confirmService.confirm({
      message: this.translate.instant('admin.userList.deleteConfirmMessage', { username: user.username }),
      header: this.translate.instant('admin.userList.deleteConfirmHeader'),
      icon: 'pi pi-trash',
      acceptLabel: this.translate.instant('admin.userList.deleteConfirmAccept'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.actionLoading.set(user.id);
        this.adminService.deleteUser(user.id).subscribe({
          next: () => {
            this.users.update((list) => list.filter((u) => u.id !== user.id));
            this.actionLoading.set(null);
            this.messageService.add({
              severity: 'success',
              summary: this.translate.instant('admin.userList.toastDeletedSummary'),
              detail: this.translate.instant('admin.userList.toastDeletedDetail', { username: user.username }),
              life: 3000,
            });
          },
          error: () => this.actionLoading.set(null),
        });
      },
    });
  }

  regeneratePasskey(user: User): void {
    this.confirmService.confirm({
      message: this.translate.instant('admin.userList.regenerateConfirmMessage', { username: user.username }),
      header: this.translate.instant('admin.userList.regenerateConfirmHeader'),
      icon: 'pi pi-key',
      acceptLabel: this.translate.instant('admin.userList.regenerateConfirmAccept'),
      rejectLabel: this.translate.instant('common.cancel'),
      accept: () => {
        this.actionLoading.set(user.id + '-passkey');
        this.adminService.regeneratePasskey(user.id).subscribe({
          next: (res) => {
            this.users.update((list) =>
              list.map((u) =>
                u.id === user.id
                  ? { ...u, hasPasskey: true, passkey: res.passkey }
                  : u
              )
            );
            this.actionLoading.set(null);
            this.passkeyReveal.set({
              userId: user.id,
              username: res.user.username,
              passkey: res.passkey,
            });
          },
          error: () => this.actionLoading.set(null),
        });
      },
    });
  }

  dismissReveal(): void {
    this.passkeyReveal.set(null);
  }

  statusSeverity(status: UserStatus): 'success' | 'warn' | 'danger' | 'secondary' {
    const map: Record<UserStatus, 'success' | 'warn' | 'danger' | 'secondary'> = {
      ACTIVE: 'success',
      PENDING: 'warn',
      REJECTED: 'danger',
    };
    return map[status] ?? 'secondary';
  }

  load(): void {
    this.loading.set(true);
    const filters: { search?: string; status?: string } = {};
    const search = this.searchQuery().trim();
    const status = this.statusFilter();
    if (search) filters.search = search;
    if (status) filters.status = status;

    this.adminService.getAllUsers(filters).subscribe({
      next: (users) => { this.users.set(users); this.loading.set(false); },
      error: () => {
        this.error.set(this.translate.instant('errors.loadUsersFailed'));
        this.loading.set(false);
      },
    });
  }
}
