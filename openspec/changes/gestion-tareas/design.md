# SDD Design — gestion-tareas

**Change:** gestion-tareas
**Phase:** design
**Date:** 2026-06-24

---

## 1. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                          │
│                                                             │
│  ┌──────────────────────┐  ┌──────────────────────┐          │
│  │   Angular SPA        │  │   Browser            │          │
│  │   (Port 4200)        │  │   JWT stored in      │          │
│  │                      │  │   localStorage       │          │
│  └──────────┬───────────┘  └──────────────────────┘          │
│             │ HttpClient + AuthInterceptor                    │
└─────────────┼─────────────────────────────────────────────────┘
              │ HTTPS
              ▼
┌─────────────────────────────────────────────────────────────┐
│                      API LAYER (ASP.NET Core)                │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Middleware Pipeline                                  │   │
│  │  ExceptionHandler → CORS → Auth → Routing           │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌──────────────────┐    ┌──────────────────────────┐      │
│  │ AuthController    │    │ TasksController           │      │
│  │ POST /auth/*      │    │ GET/POST/PUT/DELETE /api/ │      │
│  └────────┬─────────┘    │ tasks                      │      │
│           │               └──────────┬─────────────────┘      │
└───────────┼──────────────────────────┼─────────────────────────┘
            │                          │
            ▼                          ▼
┌─────────────────────────────────────────────────────────────┐
│                  APPLICATION LAYER (Use Cases)               │
│                                                             │
│  ┌─────────────────────────┐  ┌─────────────────────────┐  │
│  │ AuthService             │  │ TaskService              │  │
│  │ - Register()            │  │ - Create()               │  │
│  │ - Login()               │  │ - GetById()              │  │
│  │ - ValidatePassword()    │  │ - List(filter, page)     │  │
│  │ - GenerateJwt()         │  │ - Update()               │  │
│  └─────────────────────────┘  │ - Delete() (soft)        │  │
│                               └─────────────────────────┘  │
│  DTOs: RegisterDto, LoginDto, CreateTaskDto, UpdateTaskDto │
│  Interfaces: ITaskRepository, IUserRepository              │
└─────────────────────────────────────────────────────────────┘
            │                                              │
            │ (Dependency Inversion via interfaces)        │
            ▼                                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  INFRASTRUCTURE LAYER                        │
│                                                             │
│  ┌─────────────────────────┐  ┌─────────────────────────┐  │
│  │ UserRepository          │  │ TaskRepository           │  │
│  │ (EF Core)               │  │ (EF Core)                │  │
│  └─────────────────────────┘  └─────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ AppDbContext — SQL Server                           │   │
│  │ Tables: Users, Tasks, TaskStateChanges,             │   │
│  │         TaskDeleteLogs                              │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Layer Responsibilities

### 2.1 Domain Layer
**Path:** `src/Domain/`

| Concept | Rule |
| -------- | ---- |
| Entities | No logic, no dependencies. Just data + ID. `Task`, `User`, `TaskStateChange`, `TaskDeleteLog` |
| Enums | `TaskStatus` (0=Pendiente, 1=EnProgreso, 2=Completada) |
| Interfaces | IEntity marker only |

**Boundary:** This layer has zero external dependencies. If you comment out the rest of the solution, this layer must compile alone.

### 2.2 Application Layer
**Path:** `src/Application/`

| Concept | Rule |
| ------- | ---- |
| DTOs | Flat request/response objects. No business logic here. |
| Service interfaces | Define contracts. `ITaskRepository`, `IUserRepository`, `IPasswordHasher` |
| Service implementations | All business logic lives here. No `HttpContext`, no `DbContext` directly. |
| Validation | DTO-level validation via Data Annotations or FluentValidation. |

**Boundary:** Depends only on Domain. Infrastructure is injected via constructor (DI).

**Key behaviors (TaskService):**
```
Create(TaskCreateDto dto, int userId)
  → Validate dto
  → Build Task entity
  → repo.Create(task)
  → return TaskResponseDto

Update(int id, TaskUpdateDto dto, int userId)
  → Fetch existing task (or throw NotFound)
  → Apply dto changes to entity
  → If status changed → log TaskStateChange
  → repo.Update(task)
  → return TaskResponseDto

Delete(int id, int userId)
  → Fetch task (or throw NotFound)
  → Set IsDeleted = true, DeletedAt = now()
  → Log TaskDeleteLog
  → repo.Update(task)

List(TaskListQuery query)
  → Apply filters: status, priority, title (contains)
  → Apply pagination: Skip = (page-1)*pageSize, Take = pageSize
  → Return PagedResult<TaskResponseDto>
```

### 2.3 Infrastructure Layer
**Path:** `src/Infrastructure/`

| Concept | Rule |
| ------- | ---- |
| `AppDbContext` | EF Core context. Migrations via `dotnet ef`. Seeding handled separately. |
| Repositories | Implement `I*Repository` from Application. All LINQ-to-SQL here. |
| JWT Settings | POCO class with SecretKey, Issuer, Audience, ExpiryMinutes |
| Password Hasher | BCrypt implementation of `IPasswordHasher` |

**EF Core Configuration:**
- `Task` entity: unique index on `(Title, IsDeleted)` for soft-delete-safe uniqueness if needed.
- `User` entity: unique index on `Email`.
- `TaskStateChanges` and `TaskDeleteLogs`: no cascade delete on FK to `Task`.

### 2.4 API Layer
**Path:** `src/API/`

| Concept | Rule |
| ------- | ---- |
| Controllers | Thin. Map HTTP → Application service. Return IActionResult. |
| Middleware | Global exception handler: catches all exceptions, logs, returns 500 or 400 |
| `Program.cs` | Wire DI, configure Swagger, JWT auth, CORS, routing |

**CORS Policy:**
- Allow Angular dev server: `http://localhost:4200`
- Allow credentials: no (stateless JWT)
- Methods: GET, POST, PUT, DELETE, OPTIONS

---

## 3. API Endpoint Routing

```
/api/auth
  POST /register          → AuthController.Register
  POST /login             → AuthController.Login

/api/tasks                (all require [Authorize])
  GET    /                → TasksController.GetAll (paginated + filterable)
  GET    /{id:int}        → TasksController.GetById
  POST   /                → TasksController.Create
  PUT    /{id:int}        → TasksController.Update
  DELETE /{id:int}        → TasksController.Delete

/swagger                 → SwaggerUI (no auth)
```

**Route convention:** attribute routing on controllers.

**JWT configuration:**
- Scheme: `Bearer`
- Events: `OnAuthenticationFailed` → log, `OnChallenge` → return 401 with body
- Token lifetime: 24 hours (configurable via `JwtSettings:ExpiryHours`)

---

## 4. Angular Module Boundaries

### 4.1 App Config (standalone components, Angular v20 style)

```
AppComponent
├── provideRouter(routes)
├── provideHttpClient(withInterceptors([authInterceptor]))
└── bootstrapApplication(AppComponent, appConfig)
```

**No NgModules.** Using Angular v20 standalone component architecture throughout.

### 4.2 Route Structure

```typescript
export const routes: Routes = [
  { path: '', redirectTo: 'tasks', pathMatch: 'full' },
  { path: 'login', loadComponent: () => import('./features/auth/login.component') },
  { path: 'register', loadComponent: () => import('./features/auth/register.component') },
  {
    path: 'tasks',
    canActivate: [authGuard],
    loadComponent: () => import('./features/tasks/task-list.component'),
  },
  { path: '**', redirectTo: 'tasks' },
];
```

### 4.3 Auth Responsibilities — Separation of Concerns

| Component | Responsibility |
| --------- | -------------- |
| `AuthGuard` | **Entry gate.** `canActivate()` checks `AuthStore.isAuthenticated()`. If false, redirects to `/auth/login`. Applied via `canActivate: [authGuard]` on protected routes. |
| `guestGuard` | **Guest-only gate.** `canMatch()` redirects to `/tasks` if user is already authenticated. Applied on `/auth/login` and `/auth/register` routes. |
| `AuthInterceptor` | **In-flight guard.** Attaches `Authorization: Bearer {token}` to every outgoing request. On HTTP 401 response, clears task store and calls `AuthStore.logout()`. |
| `AuthStore` | **NgRx SignalStore.** Manages `currentUser`, `loading`, `error`, `isAuthenticated` computed, `login()`, `register()`, `logout()`, `clearError()`. Persists user state. |
| `AuthService` | **Stateless HTTP wrapper.** `login()`, `register()`, `setToken()`, `logout()`, `getToken()`, `parseJwtPayload()`. Token logic only; no state. |
| `TaskStore` | **NgRx SignalStore.** Manages `tasks`, `selectedTask`, `loading`, `totalCount`, `query`, `totalPages`, `currentPage`, CRUD methods, `setQuery()`, `clearTasks()`, `clearQuery()`, `reload()`. |

### 4.3 Component Data Flow

```
TaskListComponent
├── (init) → taskService.getTasks(filters) → tasks signal
├── (filter change) → taskService.getTasks(updatedFilters) → tasks signal
├── (create click) → open TaskModalComponent (create mode)
├── (edit click) → open TaskModalComponent (edit mode, pass task)
└── (delete click) → open TaskDeleteConfirmComponent → confirm → taskService.delete(id)

TaskModalComponent
├── (input) mode: 'create' | 'edit', task?: Task
├── (form submit) → taskService.create(dto) or taskService.update(id, dto)
├── (success) → emit saved event → parent refreshes list + closes modal
└── (cancel) → emit cancelled event → parent closes modal

TaskDeleteConfirmComponent
├── (input) task: Task
├── (confirm) → taskService.delete(id) → emit deleted → parent refreshes
└── (cancel) → emit cancelled
```

### 4.4 Service Layer

```typescript
// auth.service.ts — stateless HTTP + token helpers (no state)
@Injectable({ providedIn: 'root' })
export class AuthService {
  login(dto: LoginRequest): Observable<AuthResponse> { ... }
  register(dto: RegisterRequest): Observable<User> { ... }
  getToken(): string | null { return localStorage.getItem('auth_token'); }
  setToken(token: string): void { localStorage.setItem('auth_token', token); }
  logout(): void {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth.user');
  }
  parseJwtPayload(token: string): { [key: string]: unknown } | null { ... }
}

// task.service.ts — stateless HTTP (no state)
@Injectable({ providedIn: 'root' })
export class TaskService {
  getAll(query: TaskListQuery): Observable<PagedResult<Task>> { ... }
  getById(id: number): Observable<Task> { ... }
  create(dto: CreateTaskRequest): Observable<Task> { ... }
  update(id: number, dto: UpdateTaskRequest): Observable<Task> { ... }
  delete(id: number): Observable<void> { ... }
}

// auth.guard.ts
canActivateFn = (): boolean | UrlTree => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  if (authStore.isAuthenticated()) return true;
  return router.createUrlTree(['/auth/login']);
};

// guest.guard.ts (guest-only routes: login, register)
canMatchFn = (): boolean | UrlTree => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  if (authStore.isAuthenticated()) return router.createUrlTree(['/tasks']);
  return true;
};

// auth.interceptor.ts
intercept(req: HttpRequest<unknown>, next: HttpHandlerFn) {
  const token = inject(AuthService).getToken();
  if (token) req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        inject(TaskStore).clearError();
        inject(AuthStore).logout();
      }
      return throwError(() => err);
    })
  );
}
```

### 4.5 Path Aliases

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

All imports use `@app/` or `@env/` aliases. No relative paths in production code or tests.

---

## 5. CI/CD Pipeline — GitHub Actions

```yaml
name: CI/CD — gestion-tareas

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  DOTNET_VERSION: '8.0.x'
  NODE_VERSION: '20.x'

jobs:
  # ─── BACKEND ───────────────────────────────────────────────
  backend-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup .NET ${{ env.DOTNET_VERSION }}
        uses: actions/setup-dotnet@v4
        with:
          dotnet-version: ${{ env.DOTNET_VERSION }}

      - name: Restore dependencies
        run: dotnet restore src/API/API.csproj

      - name: Build
        run: dotnet build src/API/API.csproj --no-restore

      - name: Run unit tests
        run: dotnet test src/Application/Application.csproj --no-build --verbosity normal

  # ─── FRONTEND ───────────────────────────────────────────────
  frontend-test:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node ${{ env.NODE_VERSION }}
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Build
        run: npm run build
        env:
          NG_APP_API_URL: ${{ secrets.FRONTEND_API_URL }}

  # ─── DOCKER ─────────────────────────────────────────────────
  docker-build:
    runs-on: ubuntu-latest
    needs: [backend-test, frontend-test]
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4

      - name: Build and push Docker images
        run: |
          echo "${{ secrets.DOCKER_TOKEN }}" | docker login -u "${{ secrets.DOCKER_USER }}" --password-stdin
          docker-compose build
          docker-compose push
```

---

## 6. Trade-offs

| Decision | Pro | Con |
| -------- | --- | --- |
| Angular standalone components (no NgModules) | Simpler structure, Angular v20 default, less boilerplate | Requires understanding of `provide*` vs module imports |
| Soft delete + separate `TaskDeleteLog` table | Full audit trail for deletions | Extra table and write on delete |
| BCrypt for passwords | OWASP-recommended, salted | Slower — acceptable for personal use |
| JWT stored in localStorage | Simple, works with SSR if needed later | Vulnerable to XSS; acceptable for personal use MVP |
| EF Core raw migrations | Full control, versioned schema | Requires `dotnet ef` tool on dev machine |
| 4-layer Clean Architecture | Demonstrable SOLID, testable | Overhead for a simple CRUD — justified by exercise intent |
