import { Component, signal, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';
import { LangSwitcherComponent } from '../../../core/components/lang-switcher/lang-switcher.component';

function passwordStrength(control: AbstractControl): ValidationErrors | null {
  const val: string = control.value ?? '';
  if (val.length < 8) return { tooShort: true };
  if (!/[A-Z]/.test(val)) return { noUppercase: true };
  if (!/[0-9]/.test(val)) return { noNumber: true };
  return null;
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, InputTextModule, PasswordModule, ButtonModule, MessageModule, TranslateModule, LangSwitcherComponent],
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private readonly fb          = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly translate   = inject(TranslateService);

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName:  ['', [Validators.required, Validators.maxLength(100)]],
    email:     ['', [Validators.required, Validators.email]],
    username:  ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z0-9_]+$/)]],
    password:  ['', [Validators.required, passwordStrength]],
  });

  readonly loading = signal(false);
  readonly error   = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;
    this.error.set(null);
    this.loading.set(true);
    this.authService.register(this.form.getRawValue()).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.success.set(this.translate.instant(res.message));
      },
      error: (err) => {
        this.loading.set(false);
        const msg = err?.error?.message;
        if (Array.isArray(msg)) {
          this.error.set(msg.map((k: string) => this.translate.instant(k)).join('. '));
        } else {
          this.error.set(this.translate.instant(msg ?? 'errors.registerFallback'));
        }
      },
    });
  }

  getPasswordError(): string {
    const e = this.password.errors;
    if (!e) return '';
    if (e['tooShort'])    return this.translate.instant('auth.register.passwordTooShort');
    if (e['noUppercase']) return this.translate.instant('auth.register.passwordNoUppercase');
    if (e['noNumber'])    return this.translate.instant('auth.register.passwordNoNumber');
    return this.translate.instant('auth.register.passwordInvalid');
  }

  get firstName() { return this.form.controls.firstName; }
  get lastName()  { return this.form.controls.lastName;  }
  get email()     { return this.form.controls.email;     }
  get username()  { return this.form.controls.username;  }
  get password()  { return this.form.controls.password;  }
}
