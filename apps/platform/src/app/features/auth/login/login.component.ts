import { Component, signal, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';
import { LangSwitcherComponent } from '../../../core/components/lang-switcher/lang-switcher.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, InputTextModule, PasswordModule, ButtonModule, MessageModule, TranslateModule, LangSwitcherComponent],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly fb          = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router      = inject(Router);
  private readonly translate   = inject(TranslateService);

  readonly form = this.fb.nonNullable.group({
    identifier: ['', [Validators.required]],
    password:   ['', [Validators.required]],
    passkey:    [''],
  });

  readonly loading = signal(false);
  readonly error   = signal<string | null>(null);
  readonly step    = signal<1 | 2>(1);
  readonly requiresPasskey = signal(false);

  /** Step 1: validate credentials, check if passkey needed */
  continueToPasskey(): void {
    const { identifier, password } = this.form.controls;
    identifier.markAsTouched();
    password.markAsTouched();
    if (identifier.invalid || password.invalid || this.loading()) return;

    this.error.set(null);
    this.loading.set(true);

    this.authService.preLogin(identifier.value, password.value).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.requiresPasskey) {
          this.requiresPasskey.set(true);
          this.form.controls.passkey.setValidators([Validators.required]);
          this.form.controls.passkey.updateValueAndValidity();
          this.step.set(2);
        } else {
          // No passkey needed — login directly
          this.doLogin();
        }
      },
      error: (err) => {
        this.loading.set(false);
        const key = err?.error?.message;
        this.error.set(this.translate.instant(key ?? 'errors.loginFallback'));
      },
    });
  }

  /** Step 2 or direct: complete login */
  doLogin(): void {
    if (this.loading()) return;
    if (this.requiresPasskey()) {
      this.form.controls.passkey.markAsTouched();
      if (this.form.controls.passkey.invalid) return;
    }

    this.error.set(null);
    this.loading.set(true);

    const payload = {
      identifier: this.form.controls.identifier.value,
      password: this.form.controls.password.value,
      passkey: this.requiresPasskey() ? this.form.controls.passkey.value : undefined,
    };

    this.authService.login(payload).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.router.navigate([res.user.role === 'ADMIN' ? '/admin/users' : '/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        const key = err?.error?.message;
        this.error.set(this.translate.instant(key ?? 'errors.loginFallback'));
      },
    });
  }

  goBack(): void {
    this.step.set(1);
    this.error.set(null);
    this.form.controls.passkey.reset('');
    this.form.controls.passkey.clearValidators();
    this.form.controls.passkey.updateValueAndValidity();
    this.requiresPasskey.set(false);
  }

  submit(): void {
    if (this.step() === 1) {
      this.continueToPasskey();
    } else {
      this.doLogin();
    }
  }

  get identifier() { return this.form.controls.identifier; }
  get password()   { return this.form.controls.password; }
  get passkey()    { return this.form.controls.passkey;  }
}
