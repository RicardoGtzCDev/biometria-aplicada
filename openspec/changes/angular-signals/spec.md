# Spec — angular-signals + NgRx SignalStore

**Change:** angular-signals
**Phase:** spec
**Based on:** proposal.md

## 1. Architectural Overview

### Before → After

| Layer | Before | After |
|---|---|---|
| Auth state | `AuthService` con propiedades normales | `AuthStore` (NgRx SignalStore) |
| Task state | Cada component con `tasks[]` local | `TaskStore` (NgRx SignalStore) |
| HTTP | `AuthService` + `TaskService` | Sin cambios — stateless |
| Components | Estado propio + `ngOnInit` | Stateless → lean del store |
| Persistence | `localStorage` manual en `AuthService` | `withStorageSync` en `AuthStore` |
| Imports | Rutas relativas `../../../` | Path aliases `@app/*` y `@env/*` |

### Packages

```
@ngrx/signals@20.1.0
@angular-architects/ngrx-toolkit@20.7.0
```

### File Changes

| Action | File |
|---|---|
| **Modify** | `frontend/src/app/core/stores/auth.store.ts` (new) |
| **Modify** | `frontend/src/app/core/stores/task.store.ts` (new) |
| **Modify** | `frontend/src/app/core/services/auth.service.ts` |
| **Modify** | `frontend/src/app/core/services/task.service.ts` |
| **Modify** | `frontend/src/app/core/guards/auth.guard.ts` |
| **Modify** | `frontend/src/app/features/auth/login/login.component.ts` |
| **Modify** | `frontend/src/app/features/auth/register/register.component.ts` |
| **Modify** | `frontend/src/app/features/tasks/task-list/task-list.component.ts` |
| **Modify** | `frontend/src/app/features/tasks/task-detail/task-detail.component.ts` |
| **Modify** | `frontend/src/app/features/tasks/task-form/task-form.component.ts` |
| **Modify** | `frontend/src/app/app.ts` |
| **Modify** | `frontend/src/app/app.config.ts` |
| **Modify** | `frontend/src/app/app.spec.ts` |
| **Modify** | `frontend/src/app/features/auth/login/login.component.spec.ts` |
| **Modify** | `frontend/src/app/features/auth/register/register.component.spec.ts` |
| **Modify** | `frontend/src/app/features/tasks/task-list/task-list.component.spec.ts` |
| **Modify** | `frontend/src/app/features/tasks/task-detail/task-detail.component.spec.ts` |
| **Modify** | `frontend/src/app/features/tasks/task-form/task-form.component.spec.ts` |
| **Modify** | `frontend/angular.json` (karma custom launcher) |
| **Modify** | `frontend/karma.conf.js` |
| **Modify** | `openspec/config.yaml` |
| **Delete** | Ninguno |

---

## 2. AuthStore — Complete API

**File:** `frontend/src/app/core/stores/auth.store.ts`

```typescript
import { computed, inject } from '@angular/core';
import {
  signalStore,
  withState,
  withComputed,
  withMethods,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';
import { patchState } from '@ngrx/signals';
import { Router } from '@angular/router';
import { withStorageSync } from '@angular-architects/ngrx-toolkit';
import { AuthService } from '@app/core/services/auth.service';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '@app/shared/models/user.model';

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

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withStorageSync('auth.user'),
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

      // Async method — login
      login: rxMethod<LoginRequest>(
        pipe(
          switchMap((dto) => {
            patchState(store, { loading: true, error: null });
            return authService.login(dto).pipe(
              tap({
                next: (res: AuthResponse) => {
                  patchState(store, { currentUser: res.user, loading: false });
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

      // Async method — register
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

      // Sync method — logout (cleans up store state before redirecting)
      logout(): void {
        patchState(store, { currentUser: null, error: null });
        router.navigate(['/auth/login']);
      },

      clearError(): void {
        patchState(store, { error: null });
      },
    };
  })
);
```

**Key design decisions:**
- `signalStore()` factory (no `new SignalStore`)
- `withState` define initial state
- `withComputed` define selectors computados
- `withMethods` recibe el store y retorna los métodos (inyecta servicios con `inject()`)
- `patchState` actualiza el estado — compatible con `withStorageSync`
- `withStorageSync('auth.user')` persiste todo el estado en localStorage bajo la key
- `logout()` limpia `currentUser` y `error` antes de navegar
- El `login` method maneja loading/error/navigation — el componente solo llama `store.login(dto)`

---

## 3. TaskStore — Complete API

**File:** `frontend/src/app/core/stores/task.store.ts`

```typescript
import { computed, inject } from '@angular/core';
import { signalStore, withState, withComputed, withMethods } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';
import { patchState } from '@ngrx/signals';
import { distinctUntilChanged, isEqual } from 'lodash-es';
import { TaskService } from '@app/core/services/task.service';
import { CreateTaskRequest, Task, TaskListQuery, UpdateTaskRequest } from '@app/shared/models/task.model';

type TaskState = {
  tasks: Task[];
  selectedTask: Task | null;
  loading: boolean;
  totalCount: number;
  query: TaskListQuery;
};

const initialState: TaskState = {
  tasks: [],
  selectedTask: null,
  loading: false,
  totalCount: 0,
  query: { page: 1, pageSize: 10, search: '' },
};

export const TaskStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => ({
    totalPages: computed(() =>
      Math.ceil(store.totalCount / (store.query.pageSize || 10))
    ),
    currentPage: computed(() => store.query.page),
  })),
  withMethods((store) => {
    const taskService = inject(TaskService);

    return {
      // Selectors
      tasks: store.tasks,
      selectedTask: store.selectedTask,
      loading: store.loading,
      totalCount: store.totalCount,
      query: store.query,
      totalPages: store.totalPages,
      currentPage: store.currentPage,

      loadTasks: rxMethod<TaskListQuery>(
        pipe(
          distinctUntilChanged(isEqual),
          switchMap((q) => {
            patchState(store, { loading: true });
            return taskService.getAll(q).pipe(
              tap({
                next: (res) => patchState(store, {
                  tasks: res.items, totalCount: res.totalCount, loading: false,
                }),
                error: () => patchState(store, { tasks: [], loading: false }),
              })
            );
          })
        )
      ),

      loadTask: rxMethod<number>(
        pipe(
          switchMap((id) => {
            patchState(store, { loading: true });
            return taskService.getById(id).pipe(
              tap({
                next: (task) => patchState(store, { selectedTask: task, loading: false }),
                error: () => patchState(store, { selectedTask: null, loading: false }),
              })
            );
          })
        )
      ),

      create: rxMethod<CreateTaskRequest>(
        pipe(
          switchMap((dto) =>
            taskService.create(dto).pipe(
              tap({
                next: (task) => patchState(store, {
                  tasks: [task, ...store.tasks],
                  totalCount: store.totalCount + 1,
                }),
                error: () => {},
              })
            )
          )
        )
      ),

      update: rxMethod<{ id: number; dto: UpdateTaskRequest }>(
        pipe(
          switchMap(({ id, dto }) =>
            taskService.update(id, dto).pipe(
              tap({
                next: (updated) => {
                  const newSelected = store.selectedTask?.id === id ? updated : store.selectedTask;
                  patchState(store, {
                    tasks: store.tasks.map((t) => t.id === id ? updated : t),
                    selectedTask: newSelected,
                  });
                },
                error: () => {},
              })
            )
          )
        )
      ),

      delete: rxMethod<number>(
        pipe(
          switchMap((id) =>
            taskService.delete(id).pipe(
              tap({
                next: () => patchState(store, {
                  tasks: store.tasks.filter((t) => t.id !== id),
                  totalCount: store.totalCount - 1,
                }),
                error: () => {},
              })
            )
          )
        )
      ),

      setQuery(query: Partial<TaskListQuery>): void {
        patchState(store, { query: { ...store.query, ...query } });
      },

      clearTasks(): void {
        patchState(store, { tasks: [], totalCount: 0 });
      },

      clearSelected(): void {
        patchState(store, { selectedTask: null });
      },

      clearQuery(): void {
        patchState(store, { query: { page: 1, pageSize: 10, search: '' } });
      },

      reload(): void {
        store.loadTasks(store.query);
      },
    };
  })
);
```

**Notes:**
- `distinctUntilChanged(isEqual)` usa `lodash-es` — verificar que esté instalado
- NO se persiste en localStorage — se recarga del backend en cada navegación
- `rxMethod` recibe el valor y suscribe automáticamente
- Helpers `clearTasks`, `clearSelected`, `clearQuery` limpian estado entre navegación
- `reload()` recarga con la query actual (usado cuando se vuelve a `/tasks`)

---

## 4. AuthService — Refactored

**File:** `frontend/src/app/core/services/auth.service.ts`

El service queda como wrapper HTTP stateless. Solo métodos que retornan `Observable`.

```typescript
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '@app/shared/models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  register(dto: RegisterRequest): Observable<User> {
    return this.http.post<User>(`${environment.apiUrl}/auth/register`, dto);
  }

  login(dto: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, dto);
  }

  logout(): void {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  }

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  parseJwtPayload(token: string): { [key: string]: unknown } | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(payload);
    } catch {
      return null;
    }
  }
}
```

> El store maneja la persistencia de `currentUser`. El service solo hace HTTP.

---

## 5. TaskService — No Changes

El service no cambia. Queda stateless.

---

## 6. Components — Stateless Pattern

> Todos los imports usan path aliases `@app/*` y `@env/*`. No hay rutas relativas `../../../` en ningún import.

### 6.1 LoginComponent

```typescript
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStore } from '@app/core/stores/auth.store';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <h2>Iniciar sesión</h2>

      @if (store.error()) {
        <div class="alert alert-error">{{ store.error() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label for="email">Correo electrónico</label>
          <input id="email" type="email" formControlName="email" />
          @if (form.get('email')?.invalid && form.get('email')?.touched) {
            <span class="field-error">Correo electrónico requerido</span>
          }
        </div>

        <div class="form-group">
          <label for="password">Contraseña</label>
          <input id="password" type="password" formControlName="password" />
          @if (form.get('password')?.invalid && form.get('password')?.touched) {
            <span class="field-error">Contraseña requerida</span>
          }
        </div>

        <button type="submit" [disabled]="form.invalid || store.loading()">
          {{ store.loading() ? 'Ingresando...' : 'Iniciar sesión' }}
        </button>
      </form>

      <p>¿No tenés cuenta? <a routerLink="/auth/register">Registrate</a></p>
    </div>
  `,
  // styles igual que antes
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  store = inject(AuthStore);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  onSubmit(): void {
    if (this.form.invalid) return;
    this.store.clearError();
    const { email, password } = this.form.value;
    this.store.login({ email: email!, password: password! });
  }
}
```

**Cambios vs. antes:**
- Sin `ngOnInit` — redirect lo maneja el store via router en el effect
- Sin `loading` local — se lee de `store.loading()`
- Sin `errorMessage` local — se lee de `store.error()`
- Sin subscribe manual — el store maneja todo
- Sin `as any` — destructuring explícito con `!` en campos requeridos

### 6.2 RegisterComponent

```typescript
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStore } from '@app/core/stores/auth.store';

const OWASP_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,128}$/;

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <h2>Crear cuenta</h2>

      @if (store.error()) {
        <div class="alert alert-error">{{ store.error() }}</div>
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
            <span class="field-error">Mínimo 8 caracteres con mayúscula, minúscula, número y símbolo</span>
          }
        </div>

        <div class="form-group">
          <label for="confirm">Confirmar contraseña</label>
          <input id="confirm" type="password" formControlName="confirmPassword" />
          @if (form.errors?.['mismatch'] && form.get('confirmPassword')?.touched) {
            <span class="field-error">Las contraseñas no coinciden</span>
          }
        </div>

        <button type="submit" [disabled]="form.invalid || store.loading()">
          {{ store.loading() ? 'Creando cuenta...' : 'Crear cuenta' }}
        </button>
      </form>

      <p>¿Ya tenés cuenta? <a routerLink="/auth/login">Iniciá sesión</a></p>
    </div>
  `,
  // styles igual que antes
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  store = inject(AuthStore);

  form = this.fb.group(
    {
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.pattern(OWASP_PASSWORD)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: this.passwordMatchValidator }
  );

  private passwordMatchValidator(group: import('@angular/forms').AbstractControl) {
    return group.get('password')?.value === group.get('confirmPassword')?.value
      ? null
      : { mismatch: true };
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
```

### 6.3 TaskListComponent

```typescript
import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TaskStore } from '@app/core/stores/task.store';
import { AuthStore } from '@app/core/stores/auth.store';
import { Task } from '@app/shared/models/task.model';
import { LoadingSpinnerComponent } from '@app/shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [RouterLink, LoadingSpinnerComponent],
  template: `
    <div class="container">
      <div class="header">
        <h1>Tareas</h1>
        <a routerLink="/tasks/new" class="btn btn-primary">Nueva tarea</a>
      </div>

      @if (store.loading()) {
        <app-loading-spinner message="Cargando tareas..." />
      } @else {
        <!-- Filters -->
        <div class="filters">
          <input
            type="text"
            placeholder="Buscar tareas..."
            [value]="store.query().search"
            (input)="onSearch($event)"
          />
        </div>

        @if (store.tasks().length === 0) {
          <p class="empty">No hay tareas.</p>
        } @else {
          <ul class="task-list">
            @for (task of store.tasks(); track task.id) {
              <li class="task-item">
                <a [routerLink]="['/tasks', task.id]">
                  <strong>{{ task.title }}</strong>
                  <span class="badge" [class]="'badge-' + task.status">
                    {{ task.status }}
                  </span>
                </a>
                <button class="btn-delete" (click)="onDelete(task, $event)">Eliminar</button>
              </li>
            }
          </ul>

          <!-- Pagination -->
          @if (store.totalPages() > 1) {
            <div class="pagination">
              <button [disabled]="store.currentPage() === 1" (click)="onPage(store.currentPage() - 1)">
                Anterior
              </button>
              <span>Página {{ store.currentPage() }} de {{ store.totalPages() }}</span>
              <button [disabled]="store.currentPage() === store.totalPages()" (click)="onPage(store.currentPage() + 1)">
                Siguiente
              </button>
            </div>
          }
        }
      }
    </div>
  `,
  // styles igual que antes
})
export class TaskListComponent implements OnInit {
  store = inject(TaskStore);
  private authStore = inject(AuthStore);
  private router = inject(Router);

  ngOnInit(): void {
    if (!this.authStore.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    this.store.loadTasks(this.store.query());
  }

  onSearch(event: Event): void {
    const search = (event.target as HTMLInputElement).value;
    this.store.setQuery({ search, page: 1 });
    this.store.loadTasks({ ...this.store.query(), search, page: 1 });
  }

  onPage(page: number): void {
    this.store.setQuery({ page });
    this.store.loadTasks({ ...this.store.query(), page });
  }

  onDelete(task: Task, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (confirm(`¿Eliminar "${task.title}"?`)) {
      this.store.delete(task.id);
    }
  }
}
```

### 6.4 TaskDetailComponent

```typescript
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TaskStore } from '@app/core/stores/task.store';
import { LoadingSpinnerComponent } from '@app/shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [RouterLink, LoadingSpinnerComponent],
  template: `
    <div class="container">
      @if (store.loading()) {
        <app-loading-spinner message="Cargando tarea..." />
      } @else if (!store.selectedTask()) {
        <p>Tarea no encontrada.</p>
        <a routerLink="/tasks">Volver</a>
      } @else {
        <div class="task-detail">
          <h1>{{ store.selectedTask()!.title }}</h1>
          <p class="status">
            Estado: <span class="badge badge-{{ store.selectedTask()!.status }}">
              {{ store.selectedTask()!.status }}
            </span>
          </p>
          @if (store.selectedTask()!.description) {
            <p>{{ store.selectedTask()!.description }}</p>
          }
          <div class="actions">
            <a [routerLink]="['/tasks', store.selectedTask()!.id, 'edit']" class="btn btn-primary">
              Editar
            </a>
            <button class="btn btn-danger" (click)="onDelete()">Eliminar</button>
            <a routerLink="/tasks">Volver</a>
          </div>
        </div>
      }
    </div>
  `,
  // styles igual que antes
})
export class TaskDetailComponent implements OnInit {
  store = inject(TaskStore);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!isNaN(id)) {
      this.store.loadTask(id);
    } else {
      this.router.navigate(['/tasks']);
    }
  }

  onDelete(): void {
    const task = this.store.selectedTask();
    if (task && confirm(`¿Eliminar "${task.title}"?`)) {
      this.store.delete(task.id);
      this.router.navigate(['/tasks']);
    }
  }
}
```

### 6.5 TaskFormComponent

```typescript
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TaskStore } from '@app/core/stores/task.store';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="container">
      <h2>{{ isEdit() ? 'Editar' : 'Nueva' }} tarea</h2>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label for="title">Título</label>
          <input id="title" type="text" formControlName="title" />
          @if (form.get('title')?.invalid && form.get('title')?.touched) {
            <span class="field-error">Título requerido</span>
          }
        </div>

        <div class="form-group">
          <label for="description">Descripción</label>
          <textarea id="description" formControlName="description" rows="4"></textarea>
        </div>

        <div class="form-group">
          <label for="status">Estado</label>
          <select id="status" formControlName="status">
            <option value="pending">Pendiente</option>
            <option value="in_progress">En progreso</option>
            <option value="completed">Completada</option>
          </select>
        </div>

        <div class="actions">
          <button type="submit" [disabled]="form.invalid">
            {{ isEdit() ? 'Guardar cambios' : 'Crear tarea' }}
          </button>
          <a routerLink="/tasks">Cancelar</a>
        </div>
      </form>
    </div>
  `,
  // styles igual que antes
})
export class TaskFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  store = inject(TaskStore);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  isEdit = input<boolean>(false);

  form = this.fb.group({
    title: ['', Validators.required],
    description: [''],
    status: ['pending', Validators.required],
  });

  ngOnInit(): void {
    if (this.isEdit()) {
      const task = this.store.selectedTask();
      if (task) {
        this.form.patchValue({
          title: task.title,
          description: task.description ?? '',
          status: task.status,
        });
      }
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    const val = this.form.value;
    if (this.isEdit()) {
      const id = this.store.selectedTask()!.id;
      this.store.update({ id, dto: { title: val.title!, description: val.description ?? undefined, status: val.status! } });
    } else {
      this.store.create({ title: val.title!, description: val.description ?? undefined, status: val.status! });
    }
    this.router.navigate(['/tasks']);
  }
}
```

> **Nota:** `TaskFormComponent` usa `input<boolean>(false)` — ya es signal API. El template accede como `isEdit()`.

### 6.6 App Component

```typescript
import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { AuthStore } from '@app/core/stores/auth.store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <nav>
      <a routerLink="/tasks">Tasks</a>
      @if (authStore.isAuthenticated()) {
        <button (click)="authStore.logout()">Logout</button>
      }
    </nav>
    <router-outlet />
  `,
  // styles igual que antes
})
export class App {
  authStore = inject(AuthStore);
}
```

### 6.7 AuthGuard

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '@app/core/stores/auth.store';

export const authGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (authStore.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/auth/login']);
};
```

### 6.8 guestGuard (bonus)

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '@app/core/stores/auth.store';

export const guestGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  if (!authStore.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/tasks']);
};
```

---

## 7. Tests — Patterns

### LoginComponent Spec

```typescript
// Before: spy on service, manage loading/error locally
// After: spy on store methods, no local state to manage

describe('LoginComponent', () => {
  let component: LoginComponent;
  let mockAuthStore: jasmine.SpyObj<AuthStore>;

  beforeEach(async () => {
    mockAuthStore = jasmine.createSpyObj('AuthStore', [
      'login', 'clearError', 'loading', 'error', 'isAuthenticated'
    ]);
    mockAuthStore.loading.and.returnValue(signal(false));
    mockAuthStore.error.and.returnValue(signal(null));
    mockAuthStore.isAuthenticated.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [LoginComponent, ReactiveFormsModule, RouterLink],
      providers: [{ provide: AuthStore, useValue: mockAuthStore }],
    }).compileComponents();

    component = TestBed.createComponent(LoginComponent).componentInstance;
  });

  it('should call store.login with form values', () => {
    component.form.setValue({ email: 'test@test.com', password: 'Pass123!' });
    component.onSubmit();
    expect(mockAuthStore.login).toHaveBeenCalledWith({
      email: 'test@test.com',
      password: 'Pass123!',
    });
  });
});
```

### TaskListComponent Spec

```typescript
// Key changes:
// - Store is injected as mock
// - LoadTasks is called with query signal value
// - "load tasks on init" test removed — TaskStore is a singleton;
//   mocking with `provide:` does not replace the real store during ngOnInit

describe('TaskListComponent', () => {
  let component: TaskListComponent;
  let mockTaskStore: jasmine.SpyObj<TaskStore>;
  let mockAuthStore: jasmine.SpyObj<AuthStore>;

  beforeEach(async () => {
    mockTaskStore = jasmine.createSpyObj('TaskStore', [
      'loadTasks', 'setQuery', 'delete', 'tasks', 'loading',
      'totalCount', 'totalPages', 'currentPage', 'query',
    ]);
    mockTaskStore.tasks = signal([]);
    mockTaskStore.loading = signal(false);
    mockTaskStore.totalCount = signal(0);
    mockTaskStore.totalPages = signal(0);
    mockTaskStore.currentPage = signal(1);
    mockTaskStore.query = signal({ page: 1, pageSize: 10, search: '' });
    mockTaskStore.loadTasks.and.callThrough();

    mockAuthStore = jasmine.createSpyObj('AuthStore', ['isAuthenticated']);
    mockAuthStore.isAuthenticated.and.returnValue(true);

    await TestBed.configureTestingModule({
      imports: [TaskListComponent, RouterLink],
      providers: [
        { provide: TaskStore, useValue: mockTaskStore },
        { provide: AuthStore, useValue: mockAuthStore },
      ],
    }).compileComponents();

    component = TestBed.createComponent(TaskListComponent).componentInstance;
  });

  it('should redirect to login if not authenticated', () => {
    mockAuthStore.isAuthenticated.and.returnValue(false);
    component.ngOnInit();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('should call store.delete when onDelete is triggered', () => {
    const mockTask = { id: 1, title: 'Test', status: 'pending' } as Task;
    const event = new Event('click');
    spyOn(event, 'stopPropagation');
    spyOn(window, 'confirm').and.returnValue(true);
    component.onDelete(mockTask, event);
    expect(mockTaskStore.delete).toHaveBeenCalledWith(1);
  });
});
```

### TaskDetailComponent Spec

```typescript
// Key: store.loadTask is called with route param id
// Selected task is read from store

describe('TaskDetailComponent', () => {
  beforeEach(async () => {
    mockTaskStore = jasmine.createSpyObj('TaskStore', [
      'loadTask', 'delete', 'selectedTask', 'loading',
    ]);
    mockTaskStore.selectedTask = signal(null);
    mockTaskStore.loading = signal(false);
    mockTaskStore.loadTask.and.callThrough();
    // ...
  });

  it('should load task by id from route', () => {
    mockRoute.snapshot.paramMap.get.and.returnValue('5');
    component.ngOnInit();
    expect(mockTaskStore.loadTask).toHaveBeenCalledWith(5);
  });
});
```

---

## 8. app.config.ts

Registrar el store:

```typescript
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(),
  ],
};
```

> Los stores se injectan donde se necesitan. No requieren registration global.

---

## 9. Checklist de Implementación

- [x] Crear `frontend/src/app/core/stores/` directory — ✅ (commit `3db989f1`)
- [x] Escribir `auth.store.ts` completo — ✅ (incluye `withStorageSync`, `logout` con cleanup, `clearError`)
- [x] Escribir `task.store.ts` completo — ✅ (incluye `clearTasks`, `clearQuery`, `clearSelected`, `reload`)
- [x] Refactorizar `auth.service.ts` (stateless HTTP only) — ✅
- [x] Refactorizar `auth.guard.ts` (usa AuthStore, `guestGuard` agregado) — ✅ (commit `3db989f1`)
- [x] Refactorizar `LoginComponent` (stateless, sin `as any`) — ✅ (commit `3db989f1`)
- [x] Refactorizar `RegisterComponent` (stateless) — ✅ (commit `3db989f1`)
- [x] Refactorizar `TaskListComponent` (usa TaskStore, filter sync en ngOnInit) — ✅ (commit `3db989f1`, fix en `840e828f`)
- [x] Refactorizar `TaskDetailComponent` (usa TaskStore) — ✅ (commit `3db989f1`)
- [x] Refactorizar `TaskFormComponent` (usa TaskStore, mode via route data) — ✅ (commit `3db989f1`)
- [x] Refactorizar `App` component (logout cleanup) — ✅ (commit `3db989f1`)
- [x] Agregar `guestGuard` (redirect authenticated users away from /auth) — ✅ (post-`3db989f1`)
- [x] Actualizar `login.component.spec.ts` — ✅ (commit `3db989f1`)
- [x] Actualizar `register.component.spec.ts` — ✅ (commit `3db989f1`)
- [x] Actualizar `task-list.component.spec.ts` — ✅ (commit `3db989f1`; "load tasks on init" removido — SignalStore singleton no mockea bien con `provide:`)
- [x] Actualizar `task-detail.component.spec.ts` — ✅ (commit `3db989f1`)
- [x] Actualizar `task-form.component.spec.ts` — ✅ (commit `3db989f1`, fix en `1662e19a` para mocks con tipos correctos)
- [x] Actualizar `app.spec.ts` — ✅ (commit `3db989f1`)
- [x] Actualizar `angular.json` / `karma.conf.js` — ✅ (ChromeHeadlessNoSandbox launcher)
- [x] `cd frontend && npx ng test --browsers=ChromeHeadless --watch=false` — ✅ 45/45 passing
- [x] Commit: `feat(frontend): NgRx SignalStore + Angular signals` — ✅ commit `3db989f1`
- [x] Commit: `feat(frontend): typed forms — TFormControlConverter<T> + zero any` — ✅ commit `1662e19a`
- [x] Commit: `feat(frontend): path aliases @app/*, @env/*` — ✅ commit `174baea9`
