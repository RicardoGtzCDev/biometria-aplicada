import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../../core/stores/auth.store';
import { IRegisterForm, TFormControlCoverter } from '../../../shared/models/form.model';

const OWASP_PASSWORD =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,128}$/;

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-icon auth-icon-success">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="8.5" cy="7" r="4"/>
              <line x1="20" y1="8" x2="20" y2="14"/>
              <line x1="23" y1="11" x2="17" y2="11"/>
            </svg>
          </div>
          <h1 class="auth-title">Crear cuenta</h1>
          <p class="auth-subtitle">Completá los datos para registrarte</p>
        </div>

        @if (store.error()) {
          <div class="alert-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {{ store.error() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="auth-form">
          <div class="form-group">
            <label for="email">Correo electrónico</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              placeholder="tu@email.com"
              autocomplete="email"
            />
            @if (form.get('email')?.errors?.['required'] && form.get('email')?.touched) {
              <span class="field-error">Correo electrónico requerido</span>
            }
            @if (form.get('email')?.errors?.['email'] && form.get('email')?.touched) {
              <span class="field-error">Formato de email inválido</span>
            }
          </div>

          <div class="form-group">
            <label for="password">Contraseña</label>
            <input
              id="password"
              type="password"
              formControlName="password"
              placeholder="••••••••"
              autocomplete="new-password"
            />
            @if (form.get('password')?.errors?.['required'] && form.get('password')?.touched) {
              <span class="field-error">Contraseña requerida</span>
            }
            @if (form.get('password')?.errors?.['pattern'] && form.get('password')?.touched) {
              <span class="field-error">Mínimo 8 caracteres con mayúscula, minúscula, número y símbolo</span>
            }
          </div>

          <div class="form-group">
            <label for="confirm">Confirmar contraseña</label>
            <input
              id="confirm"
              type="password"
              formControlName="confirmPassword"
              placeholder="••••••••"
              autocomplete="new-password"
            />
            @if (form.errors?.['mismatch'] && form.get('confirmPassword')?.touched) {
              <span class="field-error">Las contraseñas no coinciden</span>
            }
          </div>

          <button type="submit" class="btn-primary btn-success" [disabled]="form.invalid || store.loading()">
            @if (store.loading()) {
              <span class="btn-loading"></span>
              Creando cuenta...
            } @else {
              Crear cuenta
            }
          </button>
        </form>

        <p class="auth-footer">
          ¿Ya tenés cuenta?
          <a routerLink="/auth/login" class="link">Iniciá sesión</a>
        </p>
      </div>
    </div>
  `,
})
export class RegisterComponent implements OnInit {
  private fb = inject(FormBuilder);
  store = inject(AuthStore);

  ngOnInit(): void {
    this.store.clearError();
  }

  form = this.fb.group<TFormControlCoverter<IRegisterForm>>(
    {
      email: new FormControl('', [Validators.required, Validators.email]),
      password: new FormControl('', [Validators.required, Validators.pattern(OWASP_PASSWORD)]),
      confirmPassword: new FormControl('', [Validators.required]),
    },
    { validators: this.passwordMatchValidator }
  );

  private passwordMatchValidator(group: import('@angular/forms').AbstractControl) {
    const pass = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return pass === confirm ? null : { mismatch: true };
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.store.clearError();
    this.store.register({
      email: this.form.value.email!,
      password: this.form.value.password!,
    });
  }
}
