import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageService } from 'primeng/api';
import { TranslateModule } from '@ngx-translate/core';
import { SettingsService } from '../../../../core/services/settings.service';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, ButtonModule, InputNumberModule, InputTextModule, MessageModule, SkeletonModule, TranslateModule],
  templateUrl: './settings.component.html',
})
export class SettingsComponent implements OnInit {
  private readonly settingsService = inject(SettingsService);
  private readonly messageService = inject(MessageService);

  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);

  topUpMinAmount = signal<number>(1000);
  cryptoWalletAddress = signal('');
  bankIban = signal('');
  bankBic = signal('');
  bankBeneficiaryName = signal('');
  bankReference = signal('');
  bankName = signal('');
  bankAddress = signal('');
  clientAddress = signal('');

  ngOnInit(): void {
    this.settingsService.getSettings().subscribe({
      next: (s) => {
        this.topUpMinAmount.set(s.topUpMinAmount);
        this.cryptoWalletAddress.set(s.cryptoWalletAddress ?? '');
        this.bankIban.set(s.bankIban ?? '');
        this.bankBic.set(s.bankBic ?? '');
        this.bankBeneficiaryName.set(s.bankBeneficiaryName ?? '');
        this.bankReference.set(s.bankReference ?? '');
        this.bankName.set(s.bankName ?? '');
        this.bankAddress.set(s.bankAddress ?? '');
        this.clientAddress.set(s.clientAddress ?? '');
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load settings.');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    this.saving.set(true);
    this.settingsService.updateSettings({
      topUpMinAmount: this.topUpMinAmount(),
      cryptoWalletAddress: this.cryptoWalletAddress(),
      bankIban: this.bankIban(),
      bankBic: this.bankBic(),
      bankBeneficiaryName: this.bankBeneficiaryName(),
      bankReference: this.bankReference(),
      bankName: this.bankName(),
      bankAddress: this.bankAddress(),
      clientAddress: this.clientAddress(),
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.messageService.add({ severity: 'success', summary: 'Saved', detail: 'Settings updated successfully.', life: 3000 });
      },
      error: () => {
        this.saving.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save settings.', life: 3000 });
      },
    });
  }
}
