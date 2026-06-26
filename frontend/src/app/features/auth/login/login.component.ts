import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../../core/stores/auth.store';
import { ILoginForm, TFormControlCoverter } from '../../../shared/models/form.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-header">
          <div class="auth-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
              <polyline points="10 17 15 12 10 7"/>
              <line x1="15" y1="12" x2="3" y2="12"/>
            </svg>
          </div>
          <h1 class="auth-title">Bienvenido de nuevo</h1>
          <p class="auth-subtitle">Ingresá tus credenciales para continuar</p>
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
            @if (form.get('email')?.invalid && form.get('email')?.touched) {
              <span class="field-error">Correo electrónico requerido</span>
            }
          </div>

          <div class="form-group">
            <label for="password">Contraseña</label>
            <input
              id="password"
              type="password"
              formControlName="password"
              placeholder="••••••••"
              autocomplete="current-password"
            />
            @if (form.get('password')?.invalid && form.get('password')?.touched) {
              <span class="field-error">Contraseña requerida</span>
            }
          </div>

          <button type="submit" class="btn-primary" [disabled]="form.invalid || store.loading()">
            @if (store.loading()) {
              <span class="btn-loading"></span>
              Ingresando...
            } @else {
              Iniciar sesión
            }
          </button>
        </form>

        <p class="auth-footer">
          ¿No tenés cuenta?
          <a routerLink="/auth/register" class="link">Creá una cuenta</a>
        </p>
      </div>
    </div>
  `,
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  store = inject(AuthStore);

  ngOnInit(): void {
    this.store.clearError();
  }

  form = this.fb.group<TFormControlCoverter<ILoginForm>>({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
  });

  onSubmit(): void {
    if (this.form.invalid) return;
    this.store.clearError();
    const { email, password } = this.form.value;
    this.store.login({ email: email!, password: password! });
  }
}
