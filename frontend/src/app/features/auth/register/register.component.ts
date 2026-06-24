import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

const OWASP_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,128}$/;

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <h2>Crear cuenta</h2>

      @if (errorMessage) {
        <div class="alert alert-error">{{ errorMessage }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label for="email">Correo electrónico</label>
          <input id="email" type="email" formControlName="email" />
          @if (form.get('email')?.errors?.['required'] && form.get('email')?.touched) {
            <span class="field-error">Correo electrónico requerido</span>
          }
          @if (form.get('email')?.errors?.['email'] && form.get('email')?.touched) {
            <span class="field-error">Formato de email inválido</span>
          }
        </div>

        <div class="form-group">
          <label for="password">Contraseña</label>
          <input id="password" type="password" formControlName="password" />
          @if (form.get('password')?.errors?.['required'] && form.get('password')?.touched) {
            <span class="field-error">Contraseña requerida</span>
          }
          @if (form.get('password')?.errors?.['pattern'] && form.get('password')?.touched) {
            <span class="field-error">
              Mínimo 8 caracteres con mayúscula, minúscula, número y símbolo
            </span>
          }
        </div>

        <div class="form-group">
          <label for="confirm">Confirmar contraseña</label>
          <input id="confirm" type="password" formControlName="confirmPassword" />
          @if (form.errors?.['mismatch'] && form.get('confirmPassword')?.touched) {
            <span class="field-error">Las contraseñas no coinciden</span>
          }
        </div>

        <button type="submit" [disabled]="form.invalid || loading">
          {{ loading ? 'Creando cuenta...' : 'Crear cuenta' }}
        </button>
      </form>

      <p>¿Ya tenés cuenta? <a routerLink="/auth/login">Iniciá sesión</a></p>
    </div>
  `,
  styles: [`
    .auth-container {
      max-width: 400px;
      margin: 4rem auto;
      padding: 2rem;
      border: 1px solid #ddd;
      border-radius: 8px;
    }
    .form-group {
      margin-bottom: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    label { font-weight: 600; font-size: 0.9rem; }
    input {
      padding: 0.5rem;
      border: 1px solid #ccc;
      border-radius: 4px;
      font-size: 1rem;
    }
    input.ng-invalid.ng-touched { border-color: #dc3545; }
    .field-error { color: #dc3545; font-size: 0.8rem; }
    .alert-error {
      padding: 0.75rem;
      background: #f8d7da;
      border: 1px solid #f5c6cb;
      border-radius: 4px;
      color: #721c24;
      margin-bottom: 1rem;
    }
    button {
      width: 100%;
      padding: 0.6rem;
      background: #198754;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 1rem;
    }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    p { text-align: center; margin-top: 1rem; font-size: 0.9rem; }
  `],
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  form = this.fb.group(
    {
      email: ['', [Validators.required, Validators.email]],
      password: [
        '',
        [Validators.required, Validators.pattern(OWASP_PASSWORD)],
      ],
      confirmPassword: ['', Validators.required],
    },
    { validators: this.passwordMatchValidator }
  );

  loading = false;
  errorMessage = '';

  private passwordMatchValidator(group: import('@angular/forms').AbstractControl) {
    const pass = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return pass === confirm ? null : { mismatch: true };
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.errorMessage = '';

    this.auth
      .register({
        email: this.form.value.email!,
        password: this.form.value.password!,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.router.navigate(['/auth/login']);
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage =
            err?.error?.error ?? 'No se pudo crear la cuenta. Intenta de nuevo.';
        },
      });
  }
}
