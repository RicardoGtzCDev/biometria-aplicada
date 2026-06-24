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
- [ ] Create solution and 4 class library projects
- [ ] Add project references (Domain ← Application ← Infrastructure ← API)
- [ ] Configure `appsettings.json` with connection string placeholder and JWT settings
- [ ] Create `Dockerfile` for ASP.NET Core (multi-stage build: restore → build → publish)
- [ ] Create `docker-compose.yml` with `backend` and `db` services
- [ ] Add `.env` template with all required env vars (not committed to git)
- [ ] Add `.dockerignore`
- [ ] Configure CORS policy in `Program.cs` skeleton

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
- [ ] Create `BaseEntity` with `Id` (int), `CreatedAt` (DateTime)
- [ ] Create `User` entity: Email, PasswordHash, CreatedAt
- [ ] Create `Task` entity: Title, Description, Status (enum), Priority (int), UpdatedAt, IsDeleted, DeletedAt, CreatedByUserId FK
- [ ] Create `TaskStateChange` entity: TaskId FK, OldStatus, NewStatus, ChangedAt, ChangedByUserId FK
- [ ] Create `TaskDeleteLog` entity: TaskId FK, DeletedAt, DeletedByUserId FK
- [ ] Create `TaskStatus` enum with 3 values
- [ ] Add unit tests: verify enum values, entity property defaults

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
- [ ] Define `RegisterDto` with `Email` (required, email format), `Password` (required)
- [ ] Define `LoginDto` with `Email`, `Password`
- [ ] Define `AuthResponseDto` with `Token`, `ExpiresAt`
- [ ] Define `CreateTaskDto`: `Title` (required, max 200), `Description` (optional, max 2000), `Priority` (1-5, default 3)
- [ ] Define `UpdateTaskDto`: all fields optional
- [ ] Define `TaskResponseDto`: all task fields including `Status` label
- [ ] Define `TaskListQuery`: `page`, `pageSize`, `status`, `priority`, `title`
- [ ] Define `PagedResult<T>`: `Items`, `TotalCount`, `Page`, `PageSize`, `TotalPages`
- [ ] Define `ValidationConstants`: OWASP regex, field max lengths
- [ ] Define `IUserRepository`: `GetByEmailAsync`, `CreateAsync`
- [ ] Define `ITaskRepository`: `CreateAsync`, `GetByIdAsync`, `GetAllAsync(paged)`, `UpdateAsync`, `DeleteAsync`
- [ ] Add unit tests: DTO validation (Data Annotations), PagedResult calculation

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
- [ ] Implement `AuthService`: `RegisterAsync` (hash password, check duplicate email, create user), `LoginAsync` (verify password, generate JWT)
- [ ] Implement `TaskService`: `CreateAsync`, `GetByIdAsync`, `GetAllAsync` (with filters + pagination), `UpdateAsync` (log state change if status changed), `DeleteAsync` (soft delete + log deletion)
- [ ] Implement `IJwtService`: `GenerateToken(userId, email)` returning string
- [ ] Implement `IPasswordHasher`: `Hash(password)`, `Verify(password, hash)` using BCrypt
- [ ] Unit test: `AuthService.RegisterAsync` — valid registration returns user
- [ ] Unit test: `AuthService.RegisterAsync` — duplicate email throws `ConflictException`
- [ ] Unit test: `AuthService.LoginAsync` — valid credentials return JWT
- [ ] Unit test: `AuthService.LoginAsync` — wrong password throws `UnauthorizedException`
- [ ] Unit test: `TaskService.CreateAsync` — valid task created with defaults
- [ ] Unit test: `TaskService.CreateAsync` — empty title throws `ValidationException`
- [ ] Unit test: `TaskService.UpdateAsync` — status change creates `TaskStateChange` record
- [ ] Unit test: `TaskService.DeleteAsync` — soft delete sets `IsDeleted = true` and creates `TaskDeleteLog`
- [ ] Unit test: `TaskService.GetAllAsync` — pagination returns correct page and total count
- [ ] Unit test: `TaskService.GetAllAsync` — filters by status, priority, title correctly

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
- [ ] Create `AppDbContext`: configure `Users`, `Tasks`, `TaskStateChanges`, `TaskDeleteLogs` tables
- [ ] Configure unique index on `Users.Email`
- [ ] Configure index on `Tasks.IsDeleted` for soft-delete filter performance
- [ ] Configure `TaskStateChanges` and `TaskDeleteLogs` without cascade delete
- [ ] Implement `UserRepository`: `GetByEmailAsync`, `CreateAsync` using DbContext
- [ ] Implement `TaskRepository`: all CRUD with soft-delete filter (`Where(t => !t.IsDeleted)`)
- [ ] Implement `BcryptPasswordHasher`: wrap BCrypt.NET, expose `Hash` and `Verify`
- [ ] Implement `JwtService`: read `JwtSettings` from DI, sign token with userId and email claims
- [ ] Add integration test: verify soft-delete filter excludes deleted tasks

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
- [ ] Create `AuthController`: `POST /api/auth/register`, `POST /api/auth/login` — map to `AuthService`
- [ ] Create `TasksController`: all 5 endpoints — map to `TaskService`, apply `[Authorize]` attribute
- [ ] Configure `[FromQuery]` for `TaskListQuery` parameters
- [ ] Create `ExceptionHandlerMiddleware`: catch `NotFoundException` → 404, `ValidationException` → 400, `ConflictException` → 409, all others → 500
- [ ] Register middleware in `Program.cs`
- [ ] Configure Swagger/OpenAPI in `Program.cs`: JWT Bearer auth scheme, XML comments
- [ ] Verify `GET /swagger` is accessible without auth
- [ ] Add unit test: controller returns correct HTTP status codes for service exceptions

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
- [ ] Initialize Angular v20 project with standalone components (no NgModules)
- [ ] Configure `app.config.ts`: `provideRouter` (lazy routes), `provideHttpClient`, `provideAnimations`
- [ ] Configure `app.routes.ts`: empty routes (filled in PR 8)
- [ ] Create `AppComponent`: `<router-outlet>` only
- [ ] Configure `environment.ts`: `apiUrl`, `environment.name`
- [ ] Configure `environment.prod.ts`: production values
- [ ] Add global styles: reset, font, CSS variables
- [ ] Create `Dockerfile`: multi-stage (npm ci → ng build), nginx for serving
- [ ] Update `docker-compose.yml` with `frontend` service (port 4200)
- [ ] Add `nginx.conf` for SPA routing (all routes → index.html)

**Estimated lines:** ~300
**Reviewer:** fresh context

---

### PR 8: Angular Core — Models, Services, Guard, Interceptor

**Goal:** HTTP layer, token management, route protection.

**Files created:**
```
src/app/
├── core/
│   ├── models/
│   │   ├── task.model.ts
│   │   └── auth.model.ts
│   ├── services/
│   │   ├── task.service.ts
│   │   ├── auth.service.ts
│   │   └── token.service.ts
│   ├── guards/
│   │   └── auth.guard.ts
│   └── interceptors/
│       └── auth.interceptor.ts
```

**Tasks:**
- [ ] Define `Task` interface: `id`, `title`, `description`, `status`, `priority`, `createdAt`, `updatedAt`, `createdByUserId`
- [ ] Define `TaskStatus` enum: `Pendiente`, `EnProgreso`, `Completada`
- [ ] Define `PagedResult<T>` interface
- [ ] Define `TaskFilters` interface: `page`, `pageSize`, `status`, `priority`, `title`
- [ ] Define `LoginRequest`, `RegisterRequest`, `AuthResponse` interfaces
- [ ] Implement `TokenService`: `getToken`, `setToken`, `clearToken`, `hasValidToken`
- [ ] Implement `AuthService`: `isAuthenticated` signal, `login()`, `register()`, `logout()`, `currentUser` signal
- [ ] Implement `TaskService`: typed HTTP calls — `getTasks(filters)`, `getTaskById(id)`, `createTask(dto)`, `updateTask(id, dto)`, `deleteTask(id)`, all return typed Observables
- [ ] Implement `AuthGuard`: `canActivate` checks `TokenService.hasValidToken()`, redirects to `/login`
- [ ] Implement `AuthInterceptor`: functional interceptor, attaches `Authorization` header with Bearer token
- [ ] Register interceptor and guard in `app.config.ts`
- [ ] Add unit tests: `TokenService`, `AuthService` mock, `AuthGuard` behavior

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
- [ ] Create `LoadingSpinnerComponent`: accepts `size` input (sm/md/lg), renders CSS spinner
- [ ] Create `ErrorMessageComponent`: accepts `message` input, renders error alert
- [ ] Create `TaskStatusPipe`: transforms `TaskStatus` enum value → human-readable label (`EnProgreso` → "En Progreso")
- [ ] Add unit tests for `TaskStatusPipe` (transform each enum value)
- [ ] Export all shared components and pipe in a shared module/index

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
- [ ] Create `LoginComponent`: reactive form (`email`, `password`), `AuthService.login()`, error handling, redirect to `/tasks` on success
- [ ] Create `RegisterComponent`: reactive form (`email`, `password`, `confirmPassword`), OWASP validation, `AuthService.register()`, error handling
- [ ] Configure routes in `app.routes.ts`: `/login` → `LoginComponent`, `/register` → `RegisterComponent`
- [ ] Add loading state during HTTP calls
- [ ] Display validation errors inline under each field
- [ ] Add unit tests: form validation (empty fields, email format, password match), service call on submit

**Estimated lines:** ~350
**Reviewer:** fresh context

---

### PR 11: Angular Features — Task List + Modal + Delete Confirm

**Goal:** Main task UI — list, filter, create/edit modal, delete confirmation.

**Files created:**
```
src/app/features/tasks/
├── task-list/
│   └── task-list.component.ts
├── task-modal/
│   └── task-modal.component.ts
└── task-delete-confirm/
    └── task-delete-confirm.component.ts
```

**Tasks:**
- [ ] Create `TaskListComponent`:
  - Fetch `tasks` on init (paged)
  - Filter form: `title` text input, `status` select, `priority` select, `page`/`pageSize` inputs
  - Table displaying: title, status badge (pipe), priority badge, createdAt, actions (edit, delete)
  - Pagination controls: prev/next buttons, page indicator, jump to page
  - "Create Task" button → opens `TaskModalComponent` in create mode
  - Edit click → opens `TaskModalComponent` in edit mode with task data
  - Delete click → opens `TaskDeleteConfirmComponent`
  - Loading and error states
- [ ] Create `TaskModalComponent`:
  - Input: `mode: 'create' | 'edit'`, `task?: Task`
  - Reactive form: `title` (required), `description` (optional), `priority` (select 1-5), `status` (select, only in edit mode)
  - Submit → call `TaskService.create()` or `TaskService.update()`
  - On success: emit `saved` event
  - Loading state during save
- [ ] Create `TaskDeleteConfirmComponent`:
  - Input: `task: Task`
  - Confirmation dialog: "Delete task '{title}'?" with Cancel/Confirm buttons
  - Confirm → call `TaskService.delete()`, emit `deleted` event
  - Loading state during delete
- [ ] Configure route in `app.routes.ts`: `/tasks` → `TaskListComponent` with `authGuard`
- [ ] Add unit tests: component renders, form validation, service call assertions

**Estimated lines:** ~800
**Reviewer:** fresh context — **flagged: exceeds 400-line budget**

> ⚠️ This PR exceeds the review budget. Recommend splitting into two PRs:
> - **PR 11a:** `TaskModalComponent` + `TaskDeleteConfirmComponent` (~400 lines)
> - **PR 11b:** `TaskListComponent` with filter/pagination (~500 lines)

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
- [ ] Write `README.md`:
  - Architecture section (Clean Architecture layers diagram)
  - Technologies section (.NET 8, Angular v20, EF Core, SQL Server, Docker)
  - Technical decisions section (reference design tradeoffs)
  - Prerequisites (Docker, .NET 8 SDK, Node 20, Angular CLI)
  - Step-by-step run instructions: clone, `.env`, `docker-compose up`
  - Manual run instructions: `dotnet run` (API), `ng serve` (frontend) with local SQL Server
  - API documentation link (`/swagger`)
  - User credentials for initial login (seed data or register)
- [ ] Finalize `ci-cd.yml` GitHub Actions workflow (backend tests, frontend build, Docker push on main)
- [ ] Add `.gitignore` entries for `appsettings.Development.json`, `.env` files, `bin/`, `obj/`, `node_modules/`
- [ ] Add migration seed script with one test user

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
**Flagged for split: 2 (4b, 11b) — recommend chained PR strategy**

---

## Non-Goals (not in any WU)

- 7-Layer UI System refactor
- Radix UI + NG-ZORRO integration
- Real-time updates
- Multi-user roles
- E2E tests (unit tests only)
- Production-grade deployment (docker-compose dev only)
