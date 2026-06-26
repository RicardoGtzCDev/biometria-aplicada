# SDD Tasks — gestion-tareas

**Change:** gestion-tareas
**Phase:** tasks
**Date:** 2026-06-24

> **Deferred refactors:** 7-Layer UI System and Radix UI + NG-ZORRO are not in MVP scope. They will be introduced as separate refactor PRs after the MVP baseline is delivered.

---

## Work Units — Chained PR Sequence

### PR 1: Project Scaffolding + Docker (Backend)

**Goal:** Bootstrap the .NET 8 solution with Clean Architecture layers and Docker setup.

**Files created:**
```
backend/
├── TaskManager.sln
├── src/
│   ├── Domain/                    # Class library, net8.0
│   ├── Application/               # Class library, net8.0
│   ├── Infrastructure/             # Class library, net8.0
│   └── API/                       # ASP.NET Core Web API, net8.0
├── tests/
│   └── Application.UnitTests/     # xUnit project
├── Dockerfile
├── .dockerignore
└── docker-compose.yml             # backend + db only (frontend separate)
```

**Tasks:**
- [x] Create solution and 4 class library projects
- [x] Add project references (Domain ← Application ← Infrastructure ← API)
- [x] Configure `appsettings.json` with connection string placeholder and JWT settings
- [x] Create `Dockerfile` for ASP.NET Core (multi-stage build: restore → build → publish)
- [x] Create `docker-compose.yml` with `backend` and `db` services
- [x] Add `.env` template with all required env vars (not committed to git)
- [x] Add `.dockerignore`
- [x] Configure CORS policy in `Program.cs` skeleton

**Estimated lines:** ~300
**Reviewer:** fresh context

---

### PR 2: Domain Layer

**Goal:** Pure domain entities and enums with zero external dependencies.

**Files created:**
```
src/Domain/
├── Domain.csproj
├── Entities/
│   ├── BaseEntity.cs              # IEntity marker, Id property
│   ├── User.cs
│   ├── Task.cs
│   ├── TaskStateChange.cs
│   └── TaskDeleteLog.cs
└── Enums/
    └── TaskStatus.cs             # Pendiente=0, EnProgreso=1, Completada=2
```

**Tasks:**
- [x] Create `BaseEntity` with `Id` (int), `CreatedAt` (DateTime)
- [x] Create `User` entity: Email, PasswordHash, CreatedAt
- [x] Create `Task` entity: Title, Description, Status (enum), Priority (int), UpdatedAt, IsDeleted, DeletedAt, CreatedByUserId FK
- [x] Create `TaskStateChange` entity: TaskId FK, OldStatus, NewStatus, ChangedAt, ChangedByUserId FK
- [x] Create `TaskDeleteLog` entity: TaskId FK, DeletedAt, DeletedByUserId FK
- [x] Create `TaskStatus` enum with 3 values
- [x] Add unit tests: verify enum values, entity property defaults

**Estimated lines:** ~200
**Reviewer:** fresh context

---

### PR 3: Application Layer — DTOs + Interfaces

**Goal:** Flat DTOs and repository interfaces. No implementation yet.

**Files created:**
```
src/Application/
├── Application.csproj
├── DTOs/
│   ├── Auth/
│   │   ├── RegisterDto.cs
│   │   ├── LoginDto.cs
│   │   └── AuthResponseDto.cs
│   └── Tasks/
│       ├── CreateTaskDto.cs
│       ├── UpdateTaskDto.cs
│       ├── TaskResponseDto.cs
│       └── TaskListQuery.cs
├── Interfaces/
│   ├── IUserRepository.cs
│   ├── ITaskRepository.cs
│   ├── IPasswordHasher.cs
│   └── IJwtService.cs
└── Common/
    ├── PagedResult.cs
    └── ValidationConstants.cs    # OWASP password regex, field lengths
```

**Tasks:**
- [x] Define `RegisterDto` with `Email` (required, email format), `Password` (required)
- [x] Define `LoginDto` with `Email`, `Password`
- [x] Define `AuthResponseDto` with `Token`, `ExpiresAt`
- [x] Define `CreateTaskDto`: `Title` (required, max 200), `Description` (optional, max 2000), `Priority` (1-5, default 3)
- [x] Define `UpdateTaskDto`: all fields optional
- [x] Define `TaskResponseDto`: all task fields including `Status` label
- [x] Define `TaskListQuery`: `page`, `pageSize`, `status`, `priority`, `title`
- [x] Define `PagedResult<T>`: `Items`, `TotalCount`, `Page`, `PageSize`, `TotalPages`
- [x] Define `ValidationConstants`: OWASP regex, field max lengths
- [x] Define `IUserRepository`: `GetByEmailAsync`, `CreateAsync`
- [x] Define `ITaskRepository`: `CreateAsync`, `GetByIdAsync`, `GetAllAsync(paged)`, `UpdateAsync`, `DeleteAsync`
- [x] Add unit tests: DTO validation (Data Annotations), PagedResult calculation

**Estimated lines:** ~350
**Reviewer:** fresh context

---

### PR 4: Application Layer — Services + Unit Tests

**Goal:** All business logic with 100% unit test coverage on service methods.

**Files created:**
```
src/Application/
└── Services/
    ├── AuthService.cs
    └── TaskService.cs
tests/Application.UnitTests/
├── Services/
│   ├── AuthServiceTests.cs
│   └── TaskServiceTests.cs
└── DTOs/
    └── ValidationTests.cs
```

**Tasks:**
- [x] Implement `AuthService`: `RegisterAsync` (hash password, check duplicate email, create user), `LoginAsync` (verify password, generate JWT)
- [x] Implement `TaskService`: `CreateAsync`, `GetByIdAsync`, `GetAllAsync` (with filters + pagination), `UpdateAsync` (log state change if status changed), `DeleteAsync` (soft delete + log deletion)
- [x] Implement `IJwtService`: `GenerateToken(userId, email)` returning string
- [x] Implement `IPasswordHasher`: `Hash(password)`, `Verify(password, hash)` using BCrypt
- [x] Unit test: `AuthService.RegisterAsync` — valid registration returns user
- [x] Unit test: `AuthService.RegisterAsync` — duplicate email throws `ConflictException`
- [x] Unit test: `AuthService.LoginAsync` — valid credentials return JWT
- [x] Unit test: `AuthService.LoginAsync` — wrong password throws `UnauthorizedException`
- [x] Unit test: `TaskService.CreateAsync` — valid task created with defaults
- [x] Unit test: `TaskService.CreateAsync` — empty title throws `ValidationException`
- [x] Unit test: `TaskService.UpdateAsync` — status change creates `TaskStateChange` record
- [x] Unit test: `TaskService.DeleteAsync` — soft delete sets `IsDeleted = true` and creates `TaskDeleteLog`
- [x] Unit test: `TaskService.GetAllAsync` — pagination returns correct page and total count
- [x] Unit test: `TaskService.GetAllAsync` — filters by status, priority, title correctly

**Estimated lines:** ~800 (services) + ~600 (tests) = ~1400
**Reviewer:** fresh context — **flagged: exceeds 400-line budget**

> ⚠️ This PR exceeds the review budget. Recommend splitting into two PRs:
> - **PR 4a:** `AuthService` + `JwtService` + `PasswordHasher` + tests (~600 lines)
> - **PR 4b:** `TaskService` + tests (~1000 lines)
> 
> Run `chained-pr` skill if user approves chained strategy.

**Reviewer:** fresh context

---

### PR 5: Infrastructure Layer

**Goal:** EF Core persistence, repository implementations, BCrypt and JWT concrete implementations.

**Files created:**
```
src/Infrastructure/
├── Infrastructure.csproj
├── Data/
│   └── AppDbContext.cs
├── Repositories/
│   ├── UserRepository.cs
│   └── TaskRepository.cs
└── Auth/
    ├── BcryptPasswordHasher.cs
    └── JwtService.cs
```

**Tasks:**
- [x] Create `AppDbContext`: configure `Users`, `Tasks`, `TaskStateChanges`, `TaskDeleteLogs` tables
- [x] Configure unique index on `Users.Email`
- [x] Configure index on `Tasks.IsDeleted` for soft-delete filter performance
- [x] Configure `TaskStateChanges` and `TaskDeleteLogs` without cascade delete
- [x] Implement `UserRepository`: `GetByEmailAsync`, `CreateAsync` using DbContext
- [x] Implement `TaskRepository`: all CRUD with soft-delete filter (`Where(t => !t.IsDeleted)`)
- [x] Implement `BcryptPasswordHasher`: wrap BCrypt.NET, expose `Hash` and `Verify`
- [x] Implement `JwtService`: read `JwtSettings` from DI, sign token with userId and email claims
- [x] Add integration test: verify soft-delete filter excludes deleted tasks

**Estimated lines:** ~400
**Reviewer:** fresh context

---

### PR 6: API Layer — Controllers + Swagger + Exception Handler

**Goal:** Thin controllers, global exception middleware, Swagger UI.

**Files created:**
```
src/API/
├── Controllers/
│   ├── AuthController.cs
│   └── TasksController.cs
├── Middleware/
│   └── ExceptionHandlerMiddleware.cs
├── Program.cs                        # Updated
└── appsettings.json                  # Updated
```

**Tasks:**
- [x] Create `AuthController`: `POST /api/auth/register`, `POST /api/auth/login` — map to `AuthService`
- [x] Create `TasksController`: all 5 endpoints — map to `TaskService`, apply `[Authorize]` attribute
- [x] Configure `[FromQuery]` for `TaskListQuery` parameters
- [x] Create `ExceptionHandlerMiddleware`: catch `NotFoundException` → 404, `ValidationException` → 400, `ConflictException` → 409, all others → 500
- [x] Register middleware in `Program.cs`
- [x] Configure Swagger/OpenAPI in `Program.cs`: JWT Bearer auth scheme, XML comments
- [x] Verify `GET /swagger` is accessible without auth
- [x] Add unit test: controller returns correct HTTP status codes for service exceptions

**Estimated lines:** ~450
**Reviewer:** fresh context

---

### PR 7: Angular Scaffolding + Docker (Frontend)

**Goal:** Angular v20 project with standalone components, routing, HTTP client, Docker setup.

**Files created:**
```
frontend/
├── angular.json
├── package.json
├── tsconfig.json
├── src/
│   ├── main.ts
│   ├── index.html
│   ├── styles.scss
│   ├── app/
│   │   ├── app.component.ts
│   │   ├── app.config.ts
│   │   ├── app.routes.ts
│   │   └── app.routes.ts
│   └── environments/
│       ├── environment.ts
│       └── environment.prod.ts
├── Dockerfile
└── docker-compose.yml                # Updated with frontend service
```

**Tasks:**
- [x] Initialize Angular v20 project with standalone components (no NgModules)
- [x] Configure `app.config.ts`: `provideRouter` (lazy routes), `provideHttpClient`, `provideAnimations`
- [x] Configure `app.routes.ts`: empty routes (filled in PR 8)
- [x] Create `AppComponent`: `<router-outlet>` only
- [x] Configure `environment.ts`: `apiUrl`, `environment.name`
- [x] Configure `environment.prod.ts`: production values
- [x] Add global styles: reset, font, CSS variables
- [x] Create `Dockerfile`: multi-stage (npm ci → ng build), nginx for serving
- [x] Update `docker-compose.yml` with `frontend` service (port 4200)
- [x] Add `nginx.conf` for SPA routing (all routes → index.html)

**Estimated lines:** ~300
**Reviewer:** fresh context

---

### PR 8: Angular Core — Models, Services, Guard, Interceptor

**Goal:** HTTP layer, token management, route protection. NgRx SignalStore manages shared state.

**Files created:**
```
src/app/
├── core/
│   ├── models/
│   │   ├── task.model.ts
│   │   └── auth.model.ts
│   ├── services/
│   │   ├── task.service.ts      # Stateless HTTP only
│   │   └── auth.service.ts      # Stateless HTTP + token helpers
│   ├── stores/
│   │   ├── auth.store.ts        # NgRx SignalStore: user, loading, error, login/logout
│   │   └── task.store.ts        # NgRx SignalStore: tasks, pagination, CRUD
│   ├── guards/
│   │   └── auth.guard.ts       # Uses AuthStore.isAuthenticated()
│   └── interceptors/
│       └── auth.interceptor.ts  # Attaches Bearer token
```

**Tasks:**
- [x] Define `Task` interface: `id`, `title`, `description`, `status`, `priority`, `createdAt`, `updatedAt`, `createdByUserId`
- [x] Define `TaskStatus` type alias: `Pendiente`, `EnProgreso`, `Completada`
- [x] Define `PagedResult<T>` interface
- [x] Define `TaskListQuery` interface: `page`, `pageSize`, `status`, `priority`, `title`
- [x] Define `LoginRequest`, `RegisterRequest`, `AuthResponse` interfaces
- [x] Implement `AuthService` (stateless HTTP + token helpers): `getToken`, `setToken`, `clearToken`, `logout`, `parseJwtPayload`
- [x] Implement `TaskService` (stateless HTTP): `getAll`, `getById`, `create`, `update`, `delete`
- [x] Implement `AuthStore` (NgRx SignalStore): `currentUser`, `loading`, `error`, `isAuthenticated` computed, `login()`, `register()`, `logout()`, `clearError()`
- [x] Implement `TaskStore` (NgRx SignalStore): `tasks`, `selectedTask`, `loading`, `totalCount`, `totalPages`, `currentPage`, `query`, `loadTasks`, `loadTask`, `create`, `update`, `delete`, `setQuery`, `clearSelected`, `clearTasks`, `clearQuery`, `reload()`
- [x] Implement `AuthGuard`: `canActivate` checks `AuthStore.isAuthenticated()`, redirects to `/auth/login`
- [x] Implement `AuthInterceptor`: functional interceptor, attaches `Authorization` header with Bearer token; on 401, clears task store and calls `authStore.logout()`
- [x] Register interceptor and guard in `app.config.ts`
- [x] Add unit tests: `AuthStore`, `TaskStore` (mocked services), `AuthGuard`

**Estimated lines:** ~500
**Reviewer:** fresh context

---

### PR 9: Angular Shared — Components, Pipes

**Goal:** Reusable UI building blocks.

**Files created:**
```
src/app/
├── shared/
│   ├── components/
│   │   ├── loading-spinner/
│   │   │   └── loading-spinner.component.ts
│   │   └── error-message/
│   │       └── error-message.component.ts
│   └── pipes/
│       └── task-status.pipe.ts
```

**Tasks:**
- [x] Create `LoadingSpinnerComponent`: accepts `size` input (sm/md/lg), renders CSS spinner
- [x] Create `ErrorMessageComponent`: accepts `message` input, renders error alert
- [x] Create `TaskStatusPipe`: transforms `TaskStatus` enum value → human-readable label (`EnProgreso` → "En Progreso")
- [x] Add unit tests for `TaskStatusPipe` (transform each enum value)
- [x] Export all shared components and pipe in a shared module/index

**Estimated lines:** ~200
**Reviewer:** fresh context

---

### PR 10: Angular Features — Auth Pages

**Goal:** Login and register pages with reactive forms and validation.

**Files created:**
```
src/app/features/auth/
├── login/
│   └── login.component.ts
└── register/
    └── register.component.ts
```

**Tasks:**
- [x] Create `LoginComponent`: reactive form (`email`, `password`), `AuthService.login()`, error handling, redirect to `/tasks` on success
- [x] Create `RegisterComponent`: reactive form (`email`, `password`, `confirmPassword`), OWASP validation, `AuthService.register()`, error handling
- [x] Configure routes in `app.routes.ts`: `/login` → `LoginComponent`, `/register` → `RegisterComponent`
- [x] Add loading state during HTTP calls
- [x] Display validation errors inline under each field
- [x] Add unit tests: form validation (empty fields, email format, password match), service call on submit

**Estimated lines:** ~350
**Reviewer:** fresh context

---

### PR 11: Angular Features — Task List + Task Form

**Goal:** Main task UI — list with filters/pagination, create/edit form, delete confirmation (modal), back-navigation filter state sync.

**Files created:**
```
src/app/features/tasks/
├── task-list/
│   └── task-list.component.ts
├── task-form/
│   └── task-form.component.ts  # Combined create/edit; no separate modal
└── task-detail/
    └── task-detail.component.ts # View-only detail page
```

**Tasks:**
- [x] Create `TaskListComponent`:
  - Reads `store.tasks()`, `store.loading()`, `store.totalPages()`, `store.currentPage()` from TaskStore
  - Filter form: `title` text input, `status` select, `priority` select
  - On filter change: `store.setQuery()` + `store.loadTasks()`; `ngOnInit` syncs form with store query (back-navigation state)
  - Table displaying: title (link to detail), status badge, priority badge, createdAt, actions (edit, delete)
  - Pagination controls: prev/next buttons + page indicator
  - "Create Task" button → navigates to `/tasks/new`
  - Edit click → navigates to `/tasks/:id/edit`
  - Delete click → `NzModalService.confirm()` → `store.delete(id)`
- [x] Create `TaskFormComponent`:
  - `mode` via route data: `isEdit` from `route.snapshot.data['isEdit']`
  - Reactive form: `title` (required, max 200), `description` (optional, max 2000), `priority` (1-5), `status` (select, only in edit mode)
  - On create: `store.create(dto)` → navigate to `/tasks`
  - On update: `store.update({ id, dto })` → navigate to `/tasks`
  - Loading state during save; error toast via `NzMessageService`
- [x] Create `TaskDetailComponent`:
  - `store.loadTask(id)` on init; reads `store.selectedTask()`
  - Edit/Delete actions; delete calls `store.delete(id)` + `router.navigate(['/tasks'])`
- [x] Configure routes: `/tasks` → `TaskListComponent`; `/tasks/new` → `TaskFormComponent` (create); `/tasks/:id/edit` → `TaskFormComponent` (edit)
- [x] All routes guarded with `authGuard`
- [x] Add unit tests: component renders, form validation, store interaction assertions

**Estimated lines:** ~800
**Reviewer:** fresh context — **flagged: exceeds 400-line budget**

> ⚠️ This PR exceeds the review budget. Recommend splitting into two PRs:
> - **PR 11a:** `TaskListComponent` with filter/pagination (~400 lines)
> - **PR 11b:** `TaskFormComponent` + `TaskDetailComponent` (~400 lines)

**Reviewer:** fresh context

---

### PR 12: README + CI/CD Finalization

**Goal:** Documentation and GitHub Actions pipeline.

**Files created:**
```
README.md
.github/
└── workflows/
    └── ci-cd.yml
```

**Tasks:**
- [x] Write `README.md`:
  - Architecture section (Clean Architecture layers diagram)
  - Technologies section (.NET 8, Angular v20, EF Core, SQL Server, Docker)
  - Technical decisions section (reference design tradeoffs)
  - Prerequisites (Docker, .NET 8 SDK, Node 20, Angular CLI)
  - Step-by-step run instructions: clone, `.env`, `docker-compose up`
  - Manual run instructions: `dotnet run` (API), `ng serve` (frontend) with local SQL Server
  - API documentation link (`/swagger`)
  - User credentials for initial login (seed data or register)
- [x] Finalize `ci-cd.yml` GitHub Actions workflow (backend tests, frontend build, Docker push on main)
- [x] Add `.gitignore` entries for `appsettings.Development.json`, `.env` files, `bin/`, `obj/`, `node_modules/`
- [x] Add migration seed script with one test user

**Estimated lines:** ~400
**Reviewer:** fresh context

---

## Work Unit Summary

| # | Work Unit | Est. Lines | Split Needed |
| - | -------- | ---------- | ------------ |
| 1 | Backend scaffolding + Docker | ~300 | no |
| 2 | Domain layer | ~200 | no |
| 3 | Application DTOs + interfaces | ~350 | no |
| 4a | AuthService + tests | ~600 | no |
| 4b | TaskService + tests | ~1000 | yes |
| 5 | Infrastructure layer | ~400 | no |
| 6 | API controllers + Swagger | ~450 | no |
| 7 | Angular scaffolding + Docker | ~300 | no |
| 8 | Angular core: services + guard + interceptor | ~500 | no |
| 9 | Angular shared components + pipes | ~200 | no |
| 10 | Angular auth pages | ~350 | no |
| 11a | Angular task modal + delete confirm | ~400 | no |
| 11b | Angular task list with filters/pagination | ~500 | yes |
| 12 | README + CI/CD | ~400 | no |

**Total WUs: 13**
**Status: ALL COMPLETE ✅**

---

## Non-Goals (not in any WU)

- 7-Layer UI System refactor
- Radix UI + NG-ZORRO integration
- Real-time updates
- Multi-user roles
- E2E tests (unit tests only)
- Production-grade deployment (docker-compose dev only)
