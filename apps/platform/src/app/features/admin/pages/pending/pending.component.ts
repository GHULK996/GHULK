import { Component, OnInit, signal, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';
import { ConfirmationService, MessageService } from 'primeng/api';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AdminService } from '../../../../core/services/admin.service';
import { User } from '../../../../core/models/user.model';

interface ApprovedPasskey {
  username: string;
  email: string;
  passkey: string;
}

@Component({
  selector: 'app-pending',
  imports: [DatePipe, ButtonModule, SkeletonModule, TagModule, MessageModule, TranslateModule],
  templateUrl: './pending.component.html',
})
export class PendingComponent implements OnInit {
  private readonly adminService   = inject(AdminService);
  private readonly confirmService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);
  private readonly translate      = inject(TranslateService);

  readonly users         = signal<User[]>([]);
  readonly loading       = signal(true);
  readonly error         = signal<string | null>(null);
  readonly actionLoading = signal<string | null>(null);
  readonly approvedKey   = signal<ApprovedPasskey | null>(null);

  ngOnInit(): void {
    this.load();
  }

  approve(user: User): void {
    this.actionLoading.set(user.id);
    this.adminService.approveUser(user.id).subscribe({
      next: (res) => {
        this.users.update((list) => list.filter((u) => u.id !== user.id));
        this.actionLoading.set(null);
        this.approvedKey.set({ username: res.user.username, email: res.user.email, passkey: res.passkey });
        const fullName = `${user.firstName} ${user.lastName}`;
        this.messageService.add({
          severity: 'success',
          summary: this.translate.instant('admin.pending.toastApprovedSummary'),
          detail: this.translate.instant('admin.pending.toastApprovedDetail', { name: fullName }),
          life: 4000,
        });
      },
      error: () => this.actionLoading.set(null),
    });
  }

  reject(user: User): void {
    const fullName = `${user.firstName} ${user.lastName}`;
    this.confirmService.confirm({
      message: this.translate.instant('admin.pending.rejectConfirmMessage', { name: fullName }),
      header: this.translate.instant('admin.pending.rejectConfirmHeader'),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('admin.pending.rejectConfirmAccept'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.actionLoading.set(user.id);
        this.adminService.rejectUser(user.id).subscribe({
          next: () => {
            this.users.update((list) => list.filter((u) => u.id !== user.id));
            this.actionLoading.set(null);
            this.messageService.add({
              severity: 'info',
              summary: this.translate.instant('admin.pending.toastRejectedSummary'),
              detail: this.translate.instant('admin.pending.toastRejectedDetail', { name: fullName }),
              life: 4000,
            });
          },
          error: () => this.actionLoading.set(null),
        });
      },
    });
  }

  dismissKey(): void {
    this.approvedKey.set(null);
  }

  private load(): void {
    this.loading.set(true);
    this.adminService.getPendingUsers().subscribe({
      next: (users) => { this.users.set(users); this.loading.set(false); },
      error: () => {
        this.error.set(this.translate.instant('errors.loadPendingFailed'));
        this.loading.set(false);
      },
    });
  }
}
