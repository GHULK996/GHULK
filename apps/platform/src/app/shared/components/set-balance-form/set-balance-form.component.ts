import { Component, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { TranslateModule } from '@ngx-translate/core';
import { Account } from '../../../core/models/account.model';

@Component({
  selector: 'app-set-balance-form',
  imports: [FormsModule, ButtonModule, DialogModule, InputNumberModule, TranslateModule],
  templateUrl: './set-balance-form.component.html',
})
export class SetBalanceFormComponent {
  readonly visible = model(false);
  readonly account = input<Account | null>(null);
  readonly loading = input(false);

  readonly submitted = output<number>();

  readonly balance = signal<number | null>(null);

  open(currentBalance: number): void {
    this.balance.set(currentBalance);
    this.visible.set(true);
  }

  get isValid(): boolean {
    return this.balance() !== null && this.balance()! >= 0;
  }

  submit(): void {
    if (!this.isValid) return;
    this.submitted.emit(this.balance()!);
  }

  cancel(): void {
    this.visible.set(false);
  }
}
