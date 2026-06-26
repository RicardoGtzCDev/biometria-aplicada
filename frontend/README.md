# Frontend — Angular 20 SPA

## Stack

| Concern | Technology |
|---------|------------|
| Framework | Angular 20 standalone components (no NgModules) |
| State | NgRx SignalStore (`AuthStore`, `TaskStore`) |
| Forms | Reactive Forms — fully typed via `TFormControlCoverter<T>` |
| HTTP | `HttpClient` + functional interceptors |
| UI | NG-ZORRO component library + custom CSS |
| Tests | Jasmine + Karma (ChromeHeadless) |
| Path resolution | `@app/*` and `@env/*` TypeScript path aliases |

## Path Aliases

```jsonc
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": "./src",
    "paths": {
      "@app/*": ["app/*"],       // All app source code
      "@env/*": ["environments/*"] // Environment files
    }
  }
}
```

Imports use absolute aliases — no relative paths anywhere in the codebase.

## Project Structure

```
src/app/
├── core/
│   ├── stores/
│   │   ├── auth.store.ts   # NgRx SignalStore: user, loading, error, auth actions
│   │   └── task.store.ts  # NgRx SignalStore: tasks, pagination, CRUD actions
│   ├── services/
│   │   ├── auth.service.ts  # Stateless HTTP wrapper + token helpers
│   │   └── task.service.ts  # Stateless HTTP wrapper
│   ├── guards/
│   │   └── auth.guard.ts   # authGuard + guestGuard (functional guards)
│   └── interceptors/
│       └── auth.interceptor.ts  # Bearer token + 401 → logout
├── features/
│   ├── auth/
│   │   ├── login/
│   │   ├── register/
│   │   └── auth.routes.ts
│   └── tasks/
│       ├── task-list/
│       ├── task-form/
│       ├── task-detail/
│       └── tasks.routes.ts
├── shared/
│   ├── components/
│   │   ├── loading-spinner/
│   │   └── error-message/
│   ├── models/
│   │   ├── task.model.ts      # Task, TaskState, DTOs, PagedResult
│   │   ├── user.model.ts      # User, AuthRequest/Response types
│   │   └── form.model.ts      # TFormControlCoverter<T> + form interfaces
│   └── pipes/
│       └── task-status.pipe.ts  # TaskState → human-readable label
└── environments/
    ├── environment.ts
    └── environment.prod.ts
```

## Development

```bash
# Install dependencies
npm install

# Start dev server (http://localhost:4200)
ng serve

# Build for production
ng build

# Run unit tests (ChromeHeadless, --no-sandbox)
ng test --watch=false --browsers=ChromeHeadless

# Lint
ng lint

# Type check
npx tsc --noEmit
```

## Forms — Typed Reactive Forms

Every form uses `TFormControlCoverter<T>` for full type safety:

```typescript
import { FormControl } from '@angular/forms';
import { ITaskForm, TFormControlCoverter } from '@app/shared/models/form.model';

export interface ITaskForm {
  title: string;
  description: string;
  priority: number;
  status: TaskState;
}

form = this.fb.group<TFormControlCoverter<ITaskForm>>({
  title: new FormControl('', [Validators.required, Validators.maxLength(200)]),
  description: new FormControl(''),
  priority: new FormControl(3, [Validators.required, Validators.min(1), Validators.max(5)]),
  status: new FormControl<'Pendiente' | 'EnProgreso' | 'Completada'>('Pendiente'),
});
```

**No `any`** anywhere in the frontend — production code or tests.

## State Management

`TaskStore` manages all task state. Components are stateless, reading from the store:

```typescript
// List component — reads from store
store = inject(TaskStore);
tasks = this.store.tasks();       // Signal<Task[]>
loading = this.store.loading();   // Signal<boolean>
totalPages = this.store.totalPages(); // Signal<number>

// Filter change — updates store
onFilterChange(): void {
  this.store.setQuery({ page: 1, title: val.title });
  this.store.loadTasks(this.store.query());
}
```

`AuthStore.logout()` clears both stores on session end:

```typescript
logout(): void {
  authService.logout();
  taskStore.clearTasks();    // tasks=[], totalCount=0, selectedTask=null
  taskStore.clearQuery();    // query reset to { page: 1, pageSize: 10 }
  // ...
}
```
