import { computed, effect, inject } from '@angular/core';
import {
  signalStore,
  withState,
  withComputed,
  withMethods,
  withHooks,
  patchState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, of, catchError } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
} from '../../shared/models/user.model';
import { jwtDecode } from 'jwt-decode';

type AuthState = {
  currentUser: User | null;
  loading: boolean;
  error: string | null;
};

const initialState: AuthState = {
  currentUser: null,
  loading: false,
  error: null,
};

function extractUserFromToken(token: string): User {
  const payload = jwtDecode<Record<string, unknown>>(token);
  return {
    id: +String(
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier']
    ),
    email: String(
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress']
    ),
    createdAt: '',
  };
}

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    isAuthenticated: computed(() => !!store.currentUser),
  })),
  withMethods((store) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    return {
      // Selectors
      currentUser: store.currentUser,
      loading: store.loading,
      error: store.error,
      isAuthenticated: store.isAuthenticated,

      validateSession: rxMethod<void>(
        pipe(
          switchMap(() => {
            const token = authService.getToken();
            if (!token) {
              patchState(store, { currentUser: null });
              return of(null);
            }

            patchState(store, { loading: true });
            return authService.validateSession().pipe(
              tap({
                next: (user: User) => {
                  patchState(store, { currentUser: user, loading: false });
                },
                error: () => {
                  // Token inválido o expirado — limpiar todo
                  authService.logout();
                  patchState(store, {
                    currentUser: null,
                    loading: false,
                  });
                },
              }),
              catchError(() => {
                authService.logout();
                patchState(store, { currentUser: null, loading: false });
                return of(null);
              })
            );
          })
        )
      ),

      login: rxMethod<LoginRequest>(
        pipe(
          switchMap((dto) => {
            patchState(store, { loading: true, error: null });
            return authService.login(dto).pipe(
              tap({
                next: (res: AuthResponse) => {
                  authService.setToken(res.token);
                  const user = extractUserFromToken(res.token);
                  patchState(store, { currentUser: user, loading: false });
                  router.navigate(['/tasks']);
                },
                error: (e: { error?: { error?: string } }) => {
                  patchState(store, {
                    loading: false,
                    error: e?.error?.error ?? 'Credenciales inválidas.',
                  });
                },
              })
            );
          })
        )
      ),

      register: rxMethod<RegisterRequest>(
        pipe(
          switchMap((dto) => {
            patchState(store, { loading: true, error: null });
            return authService.register(dto).pipe(
              tap({
                next: () => {
                  patchState(store, { loading: false });
                  router.navigate(['/auth/login']);
                },
                error: (e: { error?: { error?: string } }) => {
                  patchState(store, {
                    loading: false,
                    error: e?.error?.error ?? 'No se pudo crear la cuenta.',
                  });
                },
              })
            );
          })
        )
      ),

      logout(): void {
        authService.logout();
        patchState(store, { currentUser: null, error: null });
        router.navigate(['/auth/login']);
      },

      clearError(): void {
        patchState(store, { error: null });
      },
    };
  }),
  withHooks({
    onInit(store) {
      // Validar sesión con el backend al iniciar la app
      store.validateSession();
    },
  })
);
