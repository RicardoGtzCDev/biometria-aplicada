# Task Manager — Full Stack

ASP.NET Core 8 / Angular 20 / SQL Server / Docker.

## Stack

| Layer | Technology |
|---|---|
| Backend | ASP.NET Core 8, EF Core 8, JWT (HMAC-SHA256), BCrypt |
| Frontend | Angular 20 standalone, lazy routes, NgRx SignalStore |
| Database | SQL Server 2022 |
| Auth | OWASP-compliant passwords, JWT 24h |
| CI/CD | GitHub Actions |

## Architecture

```
┌─────────────────────────────┐     ┌──────────────┐
│     Angular 20 SPA          │────▶│  nginx      │
│     (port 4200)             │     │  reverse     │
│                             │     │  proxy       │
│  Lazy-loaded features:      │     │  (port 80)   │
│  • /auth (login, register) │     └──────┬───────┘
│  • /tasks (list, form,     │            │
│    detail)                 │            │ /api/*
└─────────────────────────────┘            ▼
                                      ┌──────────────┐
┌─────────────────────────────┐       │  ASP.NET     │
│     Docker network          │───────▶│  Core 8 API  │
│                             │       │  (port 5000) │
└─────────────────────────────┘       └──────┬───────┘
                                             │
                                      ┌──────▼───────┐
                                      │  SQL Server  │
                                      │  2022        │
                                      │  (port 1433) │
                                      └──────────────┘
```

Backend follows **Clean Architecture**:

```
src/
├── Domain/           # Pure C# — entities, enums, zero dependencies
├── Application/      # Use cases — DTOs, interfaces, services, exceptions
├── Infrastructure/   # Persistence — EF Core, repositories, BCrypt, JWT
└── API/             # Thin layer — controllers, middleware, Program.cs
```

Frontend follows **Angular standalone + SignalStore**:

```
src/app/
├── core/
│   ├── stores/       # NgRx SignalStore: auth.store.ts, task.store.ts
│   ├── services/     # HTTP services (stateless wrappers)
│   ├── guards/       # Functional guards (authGuard, guestGuard)
│   └── interceptors/ # JWT interceptor + 401 handler
├── features/         # Auth, Tasks (lazy-loaded routes)
└── shared/           # Components, pipes, models (typed forms)
```

## Technical Decisions

### Why Clean Architecture?
Separation of concerns makes the domain logic testable without infrastructure concerns. The `Domain` project has **zero external dependencies**, making it stable across technology changes.

### Why JWT with HMAC-SHA256 instead of RSA?
HMAC-SHA256 is faster and simpler for single-server or horizontally-scaled setups where the signing key can be shared securely via environment variables. RSA would be preferable if tokens needed verification by third parties without sharing a secret.

### Why soft-delete instead of hard-delete?
Audit trail. `TaskDeleteLog` records who deleted a task and when. Combined with `TaskStateChange`, the system preserves a full lifecycle history even after deletion.

### Why Angular standalone components?
Angular 20 defaults to standalone components with no NgModules. Simpler mental model, smaller bundle size, easier lazy loading.

### Why NgRx SignalStore instead of plain signals?
Plain Angular signals handle component-level state well but don't solve shared state across components or async operations cleanly. NgRx SignalStore provides:

- **Shared state**: `AuthStore` and `TaskStore` are injectable singletons consumed by multiple components.
- **`rxMethod`**: Declarative async handling with automatic subscription management — no manual subscribe/unsubscribe.
- **`patchState`**: Immutable state updates without boilerplate.
- **`distinctUntilChanged(isEqual)`**: Deep-compare query cache prevents redundant HTTP calls when filters haven't changed.

Full NgRx (actions/reducers/selectors/effects) is overkill for this project scope.

### Why TypeScript path aliases (`@app/*`, `@env/*`)?
Avoids `../../../../` relative path hell. Imports are stable regardless of file location. All imports use absolute aliases — no relative paths anywhere in the codebase.

### Why typed Reactive Forms (`TFormControlCoverter<T>`)?
Full type inference from form values. The `TFormControlCoverter<T>` utility maps an interface to `FormControl<T[P] | null>` for every field. **No `any`** anywhere in the frontend — production or tests.

### Why SQL Server instead of PostgreSQL?
Specified in the interview requirements. EF Core handles both equally well.

### Why BCrypt with work factor 12?
OWASP recommends a cost factor of at least 10. Factor 12 strikes a balance between security and response time (~250ms per hash on modern hardware).

### Why EF Core migrations over raw SQL scripts?
EF Core migrations are version-controlled, reproducible, and auto-applied on startup. Simpler for a team of one during interview development.

## Prerequisites

- Docker + Docker Compose
- .NET 8 SDK
- Node.js 20 + Angular CLI (for local frontend development)
- SQL Server 2022 (for local development without Docker)

## Quick Start (Docker)

```bash
cp backend/env.template .env
# Edit .env — set MSSQL_SA_PASSWORD and JWT_SECRET

docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:4200 |
| API | http://localhost:5000 |
| Swagger | http://localhost:5000/swagger |

## Development (local)

### Backend

```bash
cd backend
cp env.template .env   # fill in values
dotnet restore
dotnet build

# SQL Server in Docker
docker compose up db

dotnet run --project src/API
```

### Frontend

```bash
cd frontend
npm install
ng serve
# E2E tests (requires backend on :5000 and frontend on :4200)
npm run e2e
```

## Test User (Development)

On first startup with `ASPNETCORE_ENVIRONMENT=Development`, a seed user is created automatically:

| Email | Password |
|---|---|
| demo@biometria.com | Demo1234! |

Register additional users at http://localhost:4200/auth/register.

## Testing

### Backend

```bash
cd backend && dotnet test
# 54+ xUnit tests covering domain and application layers
```

### Frontend — Unit Tests

```bash
cd frontend && npx ng test --watch=false --browsers=ChromeHeadless
# 45 Jasmine specs covering components, guards, and pipes
# No `any` in production code or tests
```

### Frontend — E2E Tests (Playwright)

```bash
# Backend must be running on :5000 and frontend on :4200
cd frontend && npm run e2e
# 8 Playwright specs covering the full happy-path flow:
#   1. Create task
#   2. Pendiente badge display
#   3. Task detail view
#   4. Edit task (title, priority, status)
#   5. Edit reflected in list
#   6. Delete from table row
#   7. Logout + auth guard
#   8. Register and log in
#
# Runs sequentially (1 worker) to avoid race conditions on shared login state.
```

Video recordings are saved in `frontend/test-results/<test-name>-chromium/video.webm`. Enable/disable in `playwright.config.ts` (`video: 'on'` / `'off'`). Playback at **0.1× speed** recommended.

## Commit History

All work is on the `feat/gestion-tareas` branch. Key milestones:

| Commit | Description |
|--------|-------------|
| `df7ae56f` | .NET 8 solution scaffold + Docker |
| `27793d0f` | Domain layer (entities, enums, tests) |
| `fee3f9ed` | Application DTOs + interfaces |
| `e7984d6b` / `7169c072` | AuthService + TaskService with unit tests |
| `8fa50a50` | Infrastructure (EF Core, repos, JWT, BCrypt) |
| `aee63623` | API controllers + Swagger |
| `aa91612c` | EF Core migrations |
| `76d8d8e5` | GitHub Actions CI/CD pipeline |
| `a1759b77` | Angular v20 scaffold |
| `efcade1f` | Login + Register UI |
| `dbf5b6a7` | Task CRUD UI |
| `19cef662` | Docker compose + README |
| `eda74df7` | SDD gestion-tareas complete (13 work units) |
| `3db989f1` | NgRx SignalStore refactor (AuthStore + TaskStore) |
| `e4b7ab0c` | NgRx SignalStore documentation update |
| `1662e19a` | Typed forms (`TFormControlCoverter<T>`) + zero `any` |
| `174baea9` | Path aliases (`@app/*`, `@env/*`) |
| `c4c36f9f` | Openspec artifacts updated to reflect current state |
| E2E tests | Playwright happy-path coverage: create, detail, edit, delete, logout, register |

## API Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /api/auth/register | No | Register user |
| POST | /api/auth/login | No | Login → JWT |
| GET | /api/tasks | Yes | List tasks (paginated) |
| GET | /api/tasks/:id | Yes | Get task |
| POST | /api/tasks | Yes | Create task |
| PATCH | /api/tasks/:id | Yes | Partial update (only provided fields) |
| DELETE | /api/tasks/:id | Yes | Soft-delete task |

### Query Parameters (GET /api/tasks)

| Param | Type | Description |
|---|---|---|
| page | int | Page number (default: 1) |
| pageSize | int | Items per page (default: 10) |
| status | string | Filter by status: Pendiente, EnProgreso, Completada |
| priority | int | Filter by priority: 1–5 |
| title | string | Search by title (contains) |

## Project Structure

```
backend/
├── TaskManager.sln
├── src/
│   ├── Domain/          # Entities, enums
│   ├── Application/     # DTOs, interfaces, services, exceptions
│   ├── Infrastructure/  # EF Core, repositories, JWT, BCrypt
│   └── API/             # Controllers, middleware, Program.cs
└── tests/
    └── Application.UnitTests/

frontend/
├── e2e/                 # Playwright E2E tests (8 happy-path specs)
└── src/app/
    ├── core/
    │   ├── stores/       # NgRx SignalStore: auth.store.ts, task.store.ts
    │   ├── services/     # HTTP services (stateless wrappers)
    │   ├── guards/       # Auth guard (uses AuthStore)
    │   └── interceptors/ # JWT interceptor
    ├── features/         # Auth, Tasks (lazy-loaded)
    └── shared/           # Components, pipes, models

.github/workflows/        # GitHub Actions CI/CD
openspec/                # SDD artifacts
```
