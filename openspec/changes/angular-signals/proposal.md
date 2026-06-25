# Proposal — angular-signals + NgRx SignalStore

**Change:** angular-signals
**Phase:** proposal
**Author:** el Gentleman orchestrator
**Created:** 2026-06-25
**Updated:** 2026-06-25 (post question round)

## Problem Statement

El proyecto usa variables de instancia normales en services y components. Los problemas concretos:

1. **Estado no compartido**: `TaskListComponent` y `TaskDetailComponent` tienen copias separadas del estado de tareas. Crear/editar/eliminar en un componente no actualiza al otro.
2. **CD ineficiente**: Angular corre change detection en cada async event, incluso cuando nada cambió.
3. **Lógica duplicada**: `AuthService` mezcla estado (`isAuthenticated()`) con lógica de HTTP en el mismo service.
4. **No hay cache de queries**: `getAll()` se llama de nuevo aunque los datos no cambiaron.
5. **NgRx overkill**: una solución completa con actions/reducers/selectors/effects es demasiado ceremony para el scope de este proyecto.

## Proposed Solution

**NgRx SignalStore** — estado gestionado con signals, sin actions ni reducers.

### Library

```bash
npm install @ngrx/signals
```

### Arquitectura

```
┌─────────────────────────────────────────────────┐
│                  Components                       │
│  (stateless, leen del store, dispatch acciones)  │
└────────────────────┬────────────────────────────┘
                     │ inject(AuthStore) / inject(TaskStore)
┌────────────────────▼────────────────────────────┐
│                 SignalStore                      │
│                                                 │
│  AuthStore:                                     │
│    currentUser: Signal<User | null>             │
│    isAuthenticated: computed                    │
│    isLoading: Signal<boolean>                   │
│    error: Signal<string | null>                  │
│    login() / logout() / register()              │
│                                                 │
│  TaskStore:                                     │
│    tasks: Signal<Task[]>                         │
│    selectedTask: Signal<Task | null>             │
│    loading: Signal<boolean>                      │
│    totalCount: Signal<number>                   │
│    totalPages: computed                          │
│    query: Signal<TaskListQuery>                 │
│    getAll() / getById() / create() /            │
│    update() / delete()                           │
└─────────────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│              HTTP Services                       │
│  AuthService (solo HTTP, stateless)              │
│  TaskService (solo HTTP, stateless)               │
└─────────────────────────────────────────────────┘
```

### AuthStore (con persistencia)

```typescript
import { withStorageSync } from '@angular-architects/ngrx-toolkit';

@SignalStore({
  providedIn: 'root',
  ...withStorageSync<User | null>('auth.user'),
})
export class AuthStore {
  // State
  private _currentUser = signal<User | null>(null);
  private _loading = signal(false);
  private _error = signal<string | null>(null);

  // Selectors
  currentUser = this._currentUser.asReadonly();
  loading = this._loading.asReadonly();
  error = this._error.asReadonly();
  isAuthenticated = computed(() => !!this._currentUser());

  // Hooks for async
  login = rxMethod<LoginRequest>(pipe(
    switchMap(dto =>
      this.authService.login(dto).pipe(
        tapResponse({
          next: (res) => { this._currentUser.set(res.user); this._error.set(null); },
          error: (e: HttpErrorResponse) => this._error.set(e.error?.error ?? 'Error'),
        })
      )
    )
  ));

  // Methods
  logout() { this._currentUser.set(null); this.router.navigate(['/auth/login']); }
}
```

### TaskStore (con entity optimizado)

```typescript
@SignalStore({ providedIn: 'root' })
export class TaskStore {
  // HTTP injected in constructor
  private http = inject(TaskService);

  // State
  private _tasks = signal<Task[]>([]);
  private _selectedTask = signal<Task | null>(null);
  private _loading = signal(false);
  private _totalCount = signal(0);
  private _query = signal<TaskListQuery>({ page: 1, pageSize: 10 });

  // Selectors
  tasks = this._tasks.asReadonly();
  selectedTask = this._selectedTask.asReadonly();
  loading = this._loading.asReadonly();
  totalCount = this._totalCount.asReadonly();
  query = this._query.asReadonly();
  totalPages = computed(() => Math.ceil(this._totalCount() / this._query().pageSize));

  // Optimized load — only if filters changed (deep compare)
  loadTasks = rxMethod<TaskListQuery>(pipe(
    distinctUntilChanged(deepEqual),
    switchMap(q =>
      this.http.getAll(q).pipe(
        tapResponse({
          next: (res) => {
            this._tasks.set(res.items);
            this._totalCount.set(res.totalCount);
          },
          error: () => this._tasks.set([]),
          finalize: () => {},
        })
      )
    )
  ));

  create = rxMethod<CreateTaskRequest>(pipe(
    switchMap(dto =>
      this.http.create(dto).pipe(
        tapResponse({
          next: (task) => {
            this._tasks.update(tasks => [task, ...tasks]);
            this._totalCount.update(c => c + 1);
          },
          error: () => {},
        })
      )
    )
  ));

  update = rxMethod<{ id: number; dto: UpdateTaskRequest }>(pipe(
    switchMap(({ id, dto }) =>
      this.http.update(id, dto).pipe(
        tapResponse({
          next: (updated) => {
            this._tasks.update(ts => ts.map(t => t.id === id ? updated : t));
            if (this._selectedTask()?.id === id) this._selectedTask.set(updated);
          },
          error: () => {},
        })
      )
    )
  ));

  delete = rxMethod<number>(pipe(
    switchMap(id =>
      this.http.delete(id).pipe(
        tapResponse({
          next: () => {
            this._tasks.update(ts => ts.filter(t => t.id !== id));
            this._totalCount.update(c => c - 1);
          },
          error: () => {},
        })
      )
    )
  ));
}
```

### Components refactor (stateless)

Ya no tienen estado propio. Leen del store y dispatchan acciones:

```typescript
// LoginComponent — ejemplo del nuevo patrón
export class LoginComponent {
  private store = inject(AuthStore);
  form = inject(FormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  onSubmit() {
    if (this.form.invalid) return;
    this.store.login(this.form.value);
  }
}
```

```html
<!-- LoginComponent template -->
<button [disabled]="form.invalid || store.loading()">
  {{ store.loading() ? 'Ingresando...' : 'Iniciar sesión' }}
</button>
@if (store.error()) {
  <div class="alert-error">{{ store.error() }}</div>
}
```

## Trade-offs Considered

| Option | Pros | Cons |
|---|---|---|
| Plain Angular signals | Zero deps, simple | Sin estado compartido, sin cache, boilerplate en cada component |
| **NgRx SignalStore** | Estado compartido, `rxMethod`, `patchState`, typed | Dependencia nueva, curva de aprendizaje |
| NgRx full (actions/reducers) | Estándar enterprise | Demasiado ceremony para este scope |

NgRx SignalStore es el punto medio correcto.

## Dependencies

```bash
cd frontend
npm install @ngrx/signals@20.1.0 @angular-architects/ngrx-toolkit@20.7.0
```

- `@ngrx/signals` — estado signal compartido (v20.1.0, compatible con Angular 20)
- `@angular-architects/ngrx-toolkit` — `withStorageSync` para persistencia en localStorage (v20.7.0)
- ⚠️ DevTools para SignalStore disponible en v21+ (requiere Angular 21) — queda pendiente para segunda iteración

## Non-Goals

- Migrar a NgRx full (actions/reducers)
- Entity adapter para tareas (signal array es suficiente para < 1000 items)
- Zoneless change detection
- Persistir estado de tareas en localStorage (solo auth se persiste con `withStorageSync`)
- NgRx DevTools para SignalStore (requiere Angular 21 / `@ngrx/signals` 21+)

## Work Unit Breakdown (5 WUs)

| WU | Deliverable | Files | Lines est. |
|---|---|---|---|
| 1 | `npm install @ngrx/signals` + verify, `AuthStore` refactor | 1 | ~100 |
| 2 | `TaskStore` con cache y `rxMethod` optimizado | 1 | ~180 |
| 3 | `LoginComponent` + `RegisterComponent` stateless → consume AuthStore | 2 + 2 specs | ~150 |
| 4 | `TaskListComponent` + `TaskDetailComponent` + `TaskFormComponent` stateless | 3 + 3 specs | ~200 |
| 5 | `App` refactor, guard update, `config.yaml`, verify | 2 + verify | ~30 |
