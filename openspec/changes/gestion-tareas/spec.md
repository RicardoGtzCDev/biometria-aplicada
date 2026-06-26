# SDD Spec — gestion-tareas

**Change:** gestion-tareas
**Phase:** spec
**Date:** 2026-06-24

---

## 1. Entity Model

### Database: SQL Server

```
┌─────────────────────────────────────┐
│            Users                    │
├─────────────────────────────────────┤
│ Id              INT PK AUTO         │
│ Email           NVARCHAR(256) UNIQUE │
│ PasswordHash    NVARCHAR(512)       │
│ CreatedAt       DATETIME2           │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│            Tasks                    │
├─────────────────────────────────────┤
│ Id              INT PK AUTO         │
│ Title           NVARCHAR(200) NOT NULL
│ Description     NVARCHAR(2000)      │
│ Status          INT (enum: 0-2)     │
│ Priority        INT (1-5) DEFAULT 3 │
│ CreatedAt       DATETIME2           │
│ UpdatedAt       DATETIME2           │
│ IsDeleted       BIT DEFAULT 0       │
│ DeletedAt       DATETIME2 NULL      │
│ CreatedByUserId INT FK → Users.Id   │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│         TaskStateChanges            │
├─────────────────────────────────────┤
│ Id              INT PK AUTO         │
│ TaskId          INT FK → Tasks.Id   │
│ OldStatus       INT NULL            │
│ NewStatus       INT                 │
│ ChangedAt       DATETIME2           │
│ ChangedByUserId INT FK → Users.Id   │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│         TaskDeleteLogs              │
├─────────────────────────────────────┤
│ Id              INT PK AUTO         │
│ TaskId          INT FK → Tasks.Id   │
│ DeletedAt       DATETIME2           │
│ DeletedByUserId INT FK → Users.Id   │
└─────────────────────────────────────┘
```

### Enum: TaskStatus

| Value | Label         |
| ----- | ------------- |
| 0     | Pendiente     |
| 1     | EnProgreso    |
| 2     | Completada    |

### Enum: Priority

| Value | Label      |
| ----- | ---------- |
| 1     | Más alta   |
| 2     | Alta       |
| 3     | Media      |
| 4     | Baja       |
| 5     | Más baja   |

---

## 2. API Contract

### Base URL
```
/api
```

### Authentication

#### POST /api/auth/register
Register a new user.

**Request body:**
```json
{
  "email": "string (required, valid email format)",
  "password": "string (required, OWASP-compliant)"
}
```

**Responses:**
- `201 Created` → `{ "id": 1, "email": "..." }`
- `400 Bad Request` → `{ "errors": { "password": "..." } }`
- `409 Conflict` → `{ "error": "Email already registered" }`

**OWASP Password Policy (minimum):**
- 8 characters minimum
- 1 uppercase letter
- 1 lowercase letter
- 1 digit
- 1 special character

#### POST /api/auth/login
Authenticate and receive JWT.

**Request body:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Responses:**
- `200 OK` → `{ "token": "eyJ...", "expiresAt": "2026-06-24T..." }`
- `401 Unauthorized` → `{ "error": "Invalid credentials" }`

---

### Tasks (all require `Authorization: Bearer {token}`)

#### POST /api/tasks
Create a new task.

**Request body:**
```json
{
  "title": "string (required, max 200)",
  "description": "string (optional, max 2000)",
  "priority": "int (optional, 1-5, default 3)"
}
```

**Response:** `201 Created`
```json
{
  "id": 1,
  "title": "Revisar código",
  "description": null,
  "status": "Pendiente",
  "priority": 3,
  "createdAt": "2026-06-24T10:00:00Z",
  "updatedAt": "2026-06-24T10:00:00Z",
  "createdByUserId": 1
}
```

#### GET /api/tasks
List tasks (paginated, filterable). **Excludes soft-deleted tasks.**

**Query parameters:**
| Param | Type | Description |
|-------|------|-------------|
| `page` | int | Page number, default 1 |
| `pageSize` | int | Items per page, default 10, max 50 |
| `status` | string | Filter by status label (Pendiente, EnProgreso, Completada) |
| `priority` | int | Filter by priority value (1-5) |
| `title` | string | Partial text match on title (case-insensitive) |

**Response:** `200 OK`
```json
{
  "items": [ /* array of task objects */ ],
  "totalCount": 25,
  "page": 1,
  "pageSize": 10,
  "totalPages": 3
}
```

#### GET /api/tasks/{id}
Get a single task by ID. Returns 404 if not found or soft-deleted.

**Response:** `200 OK` — full task object
**Response:** `404 Not Found`

#### PUT /api/tasks/{id}
Update a task. If status changes, a `TaskStateChange` record is created.

**Request body (all fields optional):**
```json
{
  "title": "string",
  "description": "string",
  "status": "string (Pendiente|EnProgreso|Completada)",
  "priority": "int (1-5)"
}
```

**Response:** `200 OK` — updated task object
**Response:** `404 Not Found`

#### DELETE /api/tasks/{id}
Soft-delete a task. Sets `IsDeleted = true`, `DeletedAt = now()`. Creates a `TaskDeleteLog` record.

**Response:** `204 No Content`
**Response:** `404 Not Found`

---

## 3. HTTP Response Conventions

| Status | Meaning | Body |
|--------|---------|------|
| 200 | Success | Resource or list |
| 201 | Created | New resource |
| 204 | Deleted | No body |
| 400 | Validation error | `{ "errors": { "field": "message" } }` |
| 401 | Unauthorized | `{ "error": "..." }` |
| 404 | Not found | `{ "error": "Resource not found" }` |
| 409 | Conflict | `{ "error": "..." }` |
| 500 | Server error | `{ "error": "Internal server error" }` |

---

## 4. Angular Component Inventory

### Module Structure
```
src/app/
├── core/                       # Singleton services, guards, interceptors
│   ├── services/
│   │   ├── auth.service.ts     # Stateless HTTP + token helpers
│   │   └── task.service.ts     # Stateless HTTP calls
│   ├── stores/
│   │   ├── auth.store.ts       # NgRx SignalStore: user, loading, error, auth actions
│   │   └── task.store.ts       # NgRx SignalStore: tasks, pagination, CRUD actions
│   ├── guards/
│   │   └── auth.guard.ts       # authGuard + guestGuard (functional guards)
│   └── interceptors/
│       └── auth.interceptor.ts # Attach JWT, handle 401 → logout
├── shared/                     # Shared UI components, pipes, directives
│   ├── components/
│   │   ├── loading-spinner/   # Generic loading state
│   │   └── error-message/     # Generic error display
│   ├── models/
│   │   ├── task.model.ts      # Task, TaskState, CreateTaskRequest, UpdateTaskRequest,
│   │   │                      #   TaskListQuery, PagedResult
│   │   ├── user.model.ts      # User, RegisterRequest, LoginRequest, AuthResponse
│   │   └── form.model.ts      # TFormControlCoverter<T>, ILoginForm, IRegisterForm,
│   │                            #   IFilterForm, ITaskForm
│   ├── pipes/
│   │   └── task-status.pipe.ts # TaskState → human-readable label
│   └── index.ts               # Barrel exports
├── features/
│   ├── auth/
│   │   ├── login/             # Login page
│   │   ├── register/          # Register page
│   │   └── auth.routes.ts     # /auth/login, /auth/register (guestGuard)
│   └── tasks/
│       ├── task-list/         # Main list view with filters + pagination
│       ├── task-form/         # Create/Edit form (single component, route-based mode)
│       ├── task-detail/       # View-only detail page
│       └── tasks.routes.ts    # /tasks/* (authGuard)
└── app.routes.ts              # Routing configuration
```

### Component Responsibilities

| Component | Responsibility |
| --------- | -------------- |
| `TaskListComponent` | Read from `TaskStore`; filter form syncs with `store.query()`; pagination; delete confirmation via `NzModalService` |
| `TaskFormComponent` | Reactive form (create/edit mode via route data); `store.create()` or `store.update()`; navigate to `/tasks` on success |
| `TaskDetailComponent` | `store.loadTask(id)`; display `store.selectedTask()`; edit/delete actions |
| `AuthStore` | NgRx SignalStore: `currentUser`, `loading`, `error`, `isAuthenticated` computed; `login()`, `register()`, `logout()` |
| `TaskStore` | NgRx SignalStore: `tasks`, `selectedTask`, `loading`, `totalCount`, `query`, `totalPages`, `currentPage`; CRUD `rxMethod`s |
| `AuthService` | Stateless HTTP + token helpers (`getToken`, `setToken`, `logout`, `parseJwtPayload`) |
| `TaskService` | Stateless HTTP calls to `/api/tasks/*`, typed responses |
| `AuthInterceptor` | Attach Bearer token; on 401: clear stores + redirect to `/auth/login` |
| `AuthGuard` / `GuestGuard` | Functional guards reading from `AuthStore.isAuthenticated()` |

### Routing

```
/auth/login       → LoginComponent (standalone, guarded by guestGuard)
/auth/register    → RegisterComponent (standalone, guarded by guestGuard)
/tasks           → TaskListComponent (guarded by authGuard)
/tasks/new       → TaskFormComponent in create mode (guarded by authGuard)
/tasks/:id       → TaskDetailComponent (guarded by authGuard)
/tasks/:id/edit  → TaskFormComponent in edit mode (guarded by authGuard)
```

### Form Validation (TaskForm)

All forms use `FormControl<T>` typed via `TFormControlCoverter<T>` utility. No `any` anywhere in the frontend.

| Form | Field | Rules |
|------|-------|-------|
| Login | `email` | Required, Validators.email |
| Login | `password` | Required |
| Register | `email` | Required, Validators.email |
| Register | `password` | Required, OWASP pattern (upper, lower, digit, special, min 8) |
| Register | `confirmPassword` | Required, must match password (group validator) |
| Filter | `title` | Text input, triggers `onFilterChange()` on input |
| Filter | `status` | Select: all / Pendiente / EnProgreso / Completada |
| Filter | `priority` | Select: 1–5 |
| Task | `title` | Required, maxlength 200 |
| Task | `description` | Optional, maxlength 2000 |
| Task | `priority` | Required, min 1, max 5 |
| Task | `status` | Select: Pendiente / EnProgreso / Completada (edit mode only) |

### Loading & Error States

- Every service call sets a `loading: boolean` signal/observable.
- Components show `<app-loading-spinner>` while `loading === true`.
- HTTP errors are caught, stored in an `error` signal, and displayed via `<app-error-message>`.

---

## 5. Architecture: Backend Clean Architecture Layers

```
src/
├── Domain/           # Entities, enums, interfaces (no dependencies)
│   ├── Entities/
│   │   ├── User.cs
│   │   ├── Task.cs
│   │   └── TaskStateChange.cs
│   └── Enums/
│       └── TaskStatus.cs
│
├── Application/      # Use cases, DTOs, interfaces (depends only on Domain)
│   ├── DTOs/
│   │   ├── CreateTaskDto.cs
│   │   ├── UpdateTaskDto.cs
│   │   └── TaskResponseDto.cs
│   ├── Interfaces/
│   │   ├── ITaskRepository.cs
│   │   └── IUserRepository.cs
│   └── Services/
│       ├── TaskService.cs        # Business logic
│       └── AuthService.cs        # JWT generation, password validation
│
├── Infrastructure/   # EF Core DbContext, repositories, JWT config
│   ├── Data/
│   │   └── AppDbContext.cs
│   ├── Repositories/
│   │   ├── TaskRepository.cs
│   │   └── UserRepository.cs
│   └── Auth/
│       └── JwtSettings.cs
│
└── API/              # Controllers, middleware, Program.cs
    ├── Controllers/
    │   ├── AuthController.cs
    │   └── TasksController.cs
    ├── Middleware/
    │   └── ExceptionHandlerMiddleware.cs
    └── Program.cs
```

Dependency rule: each layer depends only on the layer directly below it. `Infrastructure` depends on `Application` via interfaces (Dependency Inversion).

---

## 6. Acceptance Criteria (spec level)

| # | Criterion | Verification |
| - | --------- | ------------ |
| AC1 | `POST /api/auth/register` creates user with hashed password | BCrypt used, plain password never stored |
| AC2 | Password validation rejects weak passwords | Unit test: min 8 chars, upper, lower, digit, special |
| AC3 | `POST /api/auth/login` returns JWT with userId claim | Token decoded claim contains sub = userId |
| AC4 | Task list excludes `IsDeleted = true` records | Unit test on repository filter |
| AC5 | Status change creates `TaskStateChange` record | Unit test on TaskService.Update |
| AC6 | Soft delete creates `TaskDeleteLog` record | Unit test on TaskService.Delete |
| AC7 | `GET /api/tasks` pagination returns correct `totalPages` | Unit test on paginated query |
| AC8 | Angular `AuthGuard` redirects unauthenticated users | Router unit test |
| AC9 | Angular `TaskService` handles 401 globally | Interceptor redirects to /login |
| AC10 | Swagger at `/swagger` lists all endpoints | Manual browser check |

---

## 7. Docker Architecture

```
docker-compose.yml
├── backend service    → ASP.NET Core (port 5000)
├── frontend service   → Angular (port 4200)
├── db service         → SQL Server (port 1433)
└── Volumes: db_data, backend_env, frontend_env
```

Environment variables (`.env` file, not committed):
```
# Backend
ASPNETCORE_ENVIRONMENT=Development
ConnectionStrings__DefaultConnection=Server=db;Database=TaskManager;User Id=sa;Password=...
JwtSettings__SecretKey=...
JwtSettings__Issuer=TaskManagerApi
JwtSettings__Audience=TaskManagerClient

# Frontend
NG_APP_API_URL=http://localhost:5000/api
```
