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

# Run E2E tests (requires backend on :5000 and frontend on :4200)
npm run e2e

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

## E2E Tests (Playwright)

Playwright E2E tests cover the full happy-path flow against the live app.

**Pre-condition:** backend must be running on `:5000` and frontend on `:4200`.

```bash
# Start both servers first, then:
cd frontend
npm run e2e
```

### Test coverage

| # | Test | What it verifies |
|---|------|-----------------|
| 1 | Create task | Form → submit → redirect to `/tasks/list` |
| 2 | Pendiente badge | Created task shows correct status badge |
| 3 | Task detail | Title, status and priority visible on detail page |
| 4 | Edit task | Title, priority and status are persisted after edit |
| 5 | Edit reflected in list | Edited task shows new title and Completada badge |
| 6 | Delete from table | Row disappears from table without navigating to detail |
| 7 | Logout | Redirects to login; auth guard blocks unauthenticated access |
| 8 | Register | New account can register and log in |

### Key selectors

The app has two different "Eliminar" buttons:
- **In the table**: scoped inside each `<tr>` row → `row.locator('button.btn-danger')`
- **In the detail page**: inside `.actions` → `page.locator('.actions button.btn-danger')`

The logout button text is **"Cerrar sesión"**, not "Logout".

Tests run **sequentially** (`workers: 1`) to avoid race conditions on shared login state.

### Video recordings

Playwright records a `.webm` video for every test run. After a test suite completes, videos are saved in `frontend/test-results/` as `<test-name>-chromium/video.webm`.

**Enable/disable** — in `playwright.config.ts`:

```typescript
use: {
  video: 'on',           // 'on' | 'off' | 'retain-on-failure'
  trace: 'off',          // 'off' | 'on-first-retry'
  screenshot: 'only-on-failure',
}
```

Playback tip: open the `.webm` in a browser or player and watch at **0.1× speed** — the app runs fast enough in tests that real-time playback makes the steps hard to follow.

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
