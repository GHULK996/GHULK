import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageService } from 'primeng/api';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { CURRENCY_OPTIONS } from '../../core/models/account.model';

@Component({
  selector: 'app-settings',
  imports: [
    DatePipe,
    FormsModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    TranslateModule,
  ],
  templateUrl: './settings.component.html',
})
export class SettingsComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly langService = inject(LanguageService);
  private readonly messageService = inject(MessageService);
  private readonly translate = inject(TranslateService);

  readonly user = this.authService.currentUser;

  readonly firstName = signal('');
  readonly lastName = signal('');
  readonly preferredCurrency = signal('USD');
  readonly preferredLanguage = signal('en');

  readonly saving = signal(false);

  readonly currencyOptions = CURRENCY_OPTIONS;
  readonly languageOptions = [
    { label: 'English', value: 'en' },
    { label: 'Espa\u00f1ol', value: 'es' },
  ];

  private originalFirstName = '';
  private originalLastName = '';
  private originalCurrency = 'USD';
  private originalLanguage = 'en';

  readonly hasChanges = computed(() =>
    this.firstName() !== this.originalFirstName ||
    this.lastName() !== this.originalLastName ||
    this.preferredCurrency() !== this.originalCurrency ||
    this.preferredLanguage() !== this.originalLanguage
  );

  ngOnInit(): void {
    this.loadFromUser();
  }

  private loadFromUser(): void {
    const u = this.user();
    if (!u) return;
    this.firstName.set(u.firstName);
    this.lastName.set(u.lastName);
    this.preferredCurrency.set(u.preferredCurrency ?? 'USD');
    this.preferredLanguage.set(u.preferredLanguage ?? 'en');
    this.originalFirstName = u.firstName;
    this.originalLastName = u.lastName;
    this.originalCurrency = u.preferredCurrency ?? 'USD';
    this.originalLanguage = u.preferredLanguage ?? 'en';
  }

  save(): void {
    this.saving.set(true);
    this.authService.updateProfile({
      firstName: this.firstName(),
      lastName: this.lastName(),
      preferredCurrency: this.preferredCurrency(),
      preferredLanguage: this.preferredLanguage(),
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.loadFromUser();
        // Apply language change to the app
        if (this.preferredLanguage() !== this.langService.getActiveLang()) {
          this.langService.setLang(this.preferredLanguage());
        }
        this.messageService.add({ severity: 'success', summary: this.translate.instant('settings.saved'), life: 3000 });
      },
      error: () => {
        this.saving.set(false);
        this.messageService.add({ severity: 'error', summary: this.translate.instant('settings.saveFailed'), life: 3000 });
      },
    });
  }
}
