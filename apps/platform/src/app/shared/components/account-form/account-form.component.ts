import { Component, effect, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TranslateModule } from '@ngx-translate/core';
import {
  Account,
  AccountType,
  CreateAccountPayload,
  Currency,
  CryptoToken,
  ACCOUNT_TYPE_OPTIONS,
  CURRENCY_OPTIONS,
  CRYPTO_TOKEN_OPTIONS,
} from '../../../core/models/account.model';

const TYPE_ICONS: Record<string, string> = {
  CHECKING: 'pi-wallet',
  SAVINGS: 'pi-chart-line',
  ESCROW: 'pi-lock',
  CRYPTO: 'pi-bitcoin',
};

const CURRENCY_ICONS: Record<string, string> = {
  USD: 'pi-dollar',
  EUR: 'pi-euro',
  AUD: 'pi-dollar',
};

const TOKEN_ICONS: Record<string, string> = {
  BTC: 'pi-bitcoin',
  ETH: 'pi-ethereum',
  SOL: 'pi-sun',
  XRP: 'pi-wave-pulse',
  USDT: 'pi-dollar',
};

@Component({
  selector: 'app-account-form',
  imports: [FormsModule, ButtonModule, DialogModule, InputTextModule, TranslateModule],
  templateUrl: './account-form.component.html',
  styleUrls: ['./account-form.component.scss'],
})
export class AccountFormComponent {
  readonly visible = model(false);
  readonly account = input<Account | null>(null);
  readonly loading = input(false);

  readonly submitted = output<CreateAccountPayload>();

  readonly name        = signal('');
  readonly type        = signal<AccountType | null>(null);
  readonly currency    = signal<Currency | null>(null);
  readonly cryptoToken = signal<CryptoToken | null>(null);

  readonly typeOptions        = ACCOUNT_TYPE_OPTIONS;
  readonly currencyOptions    = CURRENCY_OPTIONS;
  readonly cryptoTokenOptions = CRYPTO_TOKEN_OPTIONS;

  constructor() {
    effect(() => {
      if (this.visible()) {
        const a = this.account();
        this.name.set(a?.name ?? '');
        this.type.set(a?.type ?? null);
        this.currency.set(a?.currency ?? null);
        this.cryptoToken.set(a?.cryptoToken ?? null);
      }
    });
  }

  get isEditMode(): boolean { return !!this.account(); }
  get isCrypto(): boolean { return this.type() === 'CRYPTO'; }

  get headerKey(): string {
    return this.isEditMode ? 'accounts.edit.title' : 'accounts.create.title';
  }

  get isValid(): boolean {
    if (!this.name().trim() || !this.type()) return false;
    if (this.isCrypto) return !!this.cryptoToken();
    return !!this.currency();
  }

  typeIcon(value: string): string { return TYPE_ICONS[value] ?? 'pi-circle'; }
  currencyIcon(value: string): string { return CURRENCY_ICONS[value] ?? 'pi-circle'; }
  tokenIcon(value: string): string { return TOKEN_ICONS[value] ?? 'pi-circle'; }

  selectType(value: AccountType): void {
    const prev = this.type();
    this.type.set(value);
    if (prev !== value) {
      this.currency.set(null);
      this.cryptoToken.set(null);
    }
  }

  selectCurrency(value: Currency): void {
    this.currency.set(value);
  }

  selectToken(value: CryptoToken): void {
    this.cryptoToken.set(value);
  }

  submit(): void {
    if (!this.isValid) return;
    const payload: CreateAccountPayload = {
      name: this.name().trim(),
      type: this.type()!,
      currency: this.isCrypto ? 'USD' : this.currency()!,
    };
    if (this.isCrypto) {
      payload.cryptoToken = this.cryptoToken()!;
    }
    this.submitted.emit(payload);
  }

  cancel(): void {
    this.visible.set(false);
  }
}
