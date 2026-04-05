import { Component, signal, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AdminService } from '../../../../core/services/admin.service';

@Component({
  selector: 'app-add-user',
  imports: [ReactiveFormsModule, InputTextModule, PasswordModule, ButtonModule, MessageModule, TranslateModule],
  templateUrl: './add-user.component.html',
})
export class AddUserComponent {
  private readonly fb           = inject(FormBuilder);
  private readonly adminService = inject(AdminService);
  private readonly translate    = inject(TranslateService);

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName:  ['', [Validators.required, Validators.maxLength(100)]],
    email:     ['', [Validators.required, Validators.email]],
    username:  ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z0-9_]+$/)]],
    password:  ['', [Validators.required, Validators.minLength(8)]],
  });

  readonly loading     = signal(false);
  readonly error       = signal<string | null>(null);
  readonly createdInfo = signal<{ username: string; email: string; passkey: string } | null>(null);

  submit(): void {
    if (this.form.invalid || this.loading()) return;
    this.error.set(null);
    this.createdInfo.set(null);
    this.loading.set(true);
    this.adminService.createUser(this.form.getRawValue()).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.createdInfo.set({ username: res.user.username, email: res.user.email, passkey: res.passkey });
        this.form.reset();
      },
      error: (err) => {
        this.loading.set(false);
        const msg = err?.error?.message;
        if (Array.isArray(msg)) {
          this.error.set(msg.map((k: string) => this.translate.instant(k)).join('. '));
        } else {
          this.error.set(this.translate.instant(msg ?? 'errors.createUserFallback'));
        }
      },
    });
  }

  get firstName() { return this.form.controls.firstName; }
  get lastName()  { return this.form.controls.lastName;  }
  get email()     { return this.form.controls.email;     }
  get username()  { return this.form.controls.username;  }
  get password()  { return this.form.controls.password;  }
}
