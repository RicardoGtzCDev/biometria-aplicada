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
import {
  catchError,
  of,
  pipe,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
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
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
};

const initialState: AuthState = {
  currentUser: null,
  isAuthenticated: false,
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
    isAuthenticated: computed(() => store.isAuthenticated),
    loading: computed(() => store.loading),
    error: computed(() => store.error),
    currentUser: computed(() => store.currentUser),
  })),
  withMethods((store) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    return {
      login: rxMethod<LoginRequest>(
        pipe(
          switchMap((dto) => {
            patchState(store, { loading: true, error: null });
            return authService.login(dto).pipe(
              tap({
                next: (res: AuthResponse) => {
                  authService.setToken(res.token);
                  const user = extractUserFromToken(res.token);
                  patchState(store, {
                    currentUser: user,
                    isAuthenticated: true,
                    loading: false,
                  });
                  router.navigate(['/tasks']);
                },
                error: (e: { error?: { error?: string } }) => {
                  patchState(store, {
                    loading: false,
                    error: e?.error?.error ?? 'Credenciales inválidas.',
                  });
                },
              }),
              catchError((e: { error?: { error?: string } }) => {
                patchState(store, {
                  loading: false,
                  error: e?.error?.error ?? 'Credenciales inválidas.',
                });
                return throwError(() => e);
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
        patchState(store, {
          currentUser: null,
          isAuthenticated: false,
          error: null,
        });
        router.navigate(['/auth/login']);
      },

      clearError(): void {
        patchState(store, { error: null });
      },

      getToken(): string | null {
        return authService.getToken();
      },

      validateSession: rxMethod<string>(
        pipe(
          switchMap((token: string) => {
            if (!token) {
              patchState(store, {
                currentUser: null,
                isAuthenticated: false,
                loading: false,
              });
              return of(null);
            }

            patchState(store, { loading: true });
            return authService.validateSession().pipe(
              tap({
                next: (user: User) => {
                  patchState(store, {
                    currentUser: user,
                    isAuthenticated: true,
                    loading: false,
                  });
                },
                error: () => {
                  authService.logout();
                  patchState(store, {
                    currentUser: null,
                    isAuthenticated: false,
                    loading: false,
                  });
                },
              }),
              catchError(() => {
                authService.logout();
                patchState(store, {
                  currentUser: null,
                  isAuthenticated: false,
                  loading: false,
                });
                return of(null);
              })
            );
          })
        )
      ),
    };
  }),
  withHooks({
    onInit(store) {
      // effect() runs synchronously on init (TalentoFront pattern):
      // reads token via store.getToken() and triggers server-side validation
      effect(() => {
        const token = store.getToken() ?? '';
        store.validateSession(token);
      });
    },
  })
);
