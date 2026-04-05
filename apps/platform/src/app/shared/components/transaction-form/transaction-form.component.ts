import { Component, model, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { TranslateModule } from '@ngx-translate/core';
import {
  CreateTransactionPayload,
  TransactionType,
  TRANSACTION_TYPE_OPTIONS,
} from '../../../core/models/account.model';

@Component({
  selector: 'app-transaction-form',
  imports: [FormsModule, ButtonModule, DialogModule, SelectModule, InputNumberModule, InputTextModule, TranslateModule],
  templateUrl: './transaction-form.component.html',
})
export class TransactionFormComponent {
  readonly visible = model(false);
  readonly loading = input(false);

  readonly submitted = output<CreateTransactionPayload>();

  readonly type        = signal<TransactionType | null>(null);
  readonly amount      = signal<number | null>(null);
  readonly description = signal('');

  readonly txTypeOptions = TRANSACTION_TYPE_OPTIONS;

  get isValid(): boolean {
    return !!this.type() && !!this.amount() && this.amount()! > 0;
  }

  open(): void {
    this.type.set(null);
    this.amount.set(null);
    this.description.set('');
    this.visible.set(true);
  }

  submit(): void {
    if (!this.isValid) return;
    this.submitted.emit({
      type: this.type()!,
      amount: this.amount()!,
      description: this.description().trim() || undefined,
    });
  }

  cancel(): void {
    this.visible.set(false);
  }
}
