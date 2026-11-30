import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/error-message';

/** Règles par défaut d'ASP.NET Identity, vérifiées aussi côté front pour un retour immédiat. */
const PASSWORD_RULES = [
  { label: '6 caractères minimum', test: (v: string) => v.length >= 6 },
  { label: 'une majuscule', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'une minuscule', test: (v: string) => /[a-z]/.test(v) },
  { label: 'un chiffre', test: (v: string) => /\d/.test(v) },
  { label: 'un caractère spécial', test: (v: string) => /[^a-zA-Z0-9]/.test(v) },
];

function strongPassword(control: AbstractControl<string>): ValidationErrors | null {
  return PASSWORD_RULES.every((r) => r.test(control.value ?? '')) ? null : { weakPassword: true };
}

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  return group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true };
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group(
    {
      username: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9._@+-]+$/)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, strongPassword]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  private readonly password = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  protected readonly rules = computed(() =>
    PASSWORD_RULES.map((r) => ({ label: r.label, ok: r.test(this.password()) })),
  );

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    const { username, email, password } = this.form.getRawValue();

    this.auth.register({ username: username.trim(), email: email.trim(), password }).subscribe({
      next: () =>
        this.router.navigate(['/login'], { queryParams: { registered: 1, username: username.trim() } }),
      error: (err) => {
        this.error.set(errorMessage(err, 'Inscription impossible.'));
        this.loading.set(false);
      },
    });
  }
}
