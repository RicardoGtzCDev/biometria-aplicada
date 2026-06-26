import { effect, inject } from '@angular/core';
import {
  signalStore,
  withState,
  withMethods,
  withHooks,
  patchState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import {
  of,
  pipe,
  switchMap,
} from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { Router } from '@angular/router';
import { AuthService } from '@app/core/services/auth.service';
import { TaskStore } from '@app/core/stores/task.store';
import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
} from '@app/shared/models/user.model';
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
  withMethods((store) => {
    const authService = inject(AuthService);
    const taskStore = inject(TaskStore);
    const router = inject(Router);

    return {
      login: rxMethod<LoginRequest>(
        pipe(
          switchMap((dto) => {
            patchState(store, { loading: true, error: null });
            return authService.login(dto).pipe(
              tapResponse({
                next: (res: AuthResponse) => {
                  authService.setToken(res.token);
                  const user = extractUserFromToken(res.token);
                  patchState(store, {
                    currentUser: user,
                    isAuthenticated: true,
                    loading: false,
                  });
                  taskStore.clearTasks();
                  taskStore.clearQuery();
                  taskStore.loadTasks({ page: 1, pageSize: 10 });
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
              tapResponse({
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
        taskStore.clearTasks();
        taskStore.clearQuery();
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
              tapResponse({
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
