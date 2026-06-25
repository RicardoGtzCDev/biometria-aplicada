# Task Manager — Full Stack

.NET 8 / Angular 20 / SQL Server / Docker.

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
│  • /auth (login, register)  │     └──────┬───────┘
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

Backend follows **Clean Architecture** (Onion Architecture):

```
src/
├── Domain/           # Pure C# — entities, enums, zero dependencies
├── Application/      # Use cases — DTOs, interfaces, services, exceptions
├── Infrastructure/   # Persistence — EF Core, repositories, BCrypt, JWT
└── API/              # Thin layer — controllers, middleware, Program.cs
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
- **`withStorageSync`**: Auth persistence to localStorage with no extra code.
- **Deep-compare query cache**: `distinctUntilChanged(isEqual)` prevents redundant HTTP calls when filters haven't changed.

Full NgRx (actions/reducers/selectors/effects) is overkill for this project scope.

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
cp env.template .env
npm install
npm start
```

## Test User (Development)

On first startup with `ASPNETCORE_ENVIRONMENT=Development`, a seed user is created automatically:

| Email | Password |
|---|---|
| demo@biometria.com | Demo1234! |

Register additional users at http://localhost:4200/auth/register.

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
└── src/app/
    ├── core/
    │   ├── stores/       # NgRx SignalStore: auth.store.ts, task.store.ts
    │   ├── services/     # HTTP services (stateless wrappers)
    │   ├── guards/       # Auth guard (uses AuthStore)
    │   └── interceptors/ # JWT interceptor
    ├── features/         # Auth, Tasks (lazy-loaded)
    └── shared/           # Components, pipes, models

.github/workflows/        # GitHub Actions CI/CD
openspec/                 # SDD artifacts
```

## Feature Branches (chained PRs)

| # | Branch | Deliverable |
|---|---|---|
| 1 | feat/gestion-tareas-01-scaffolding | Solution, projects, docker |
| 2 | feat/gestion-tareas-02-domain | Entities, enums, tests |
| 3 | feat/gestion-tareas-03-app-dtos | DTOs, interfaces, tests |
| 4a | feat/gestion-tareas-04-auth-service | AuthService + tests |
| 4b | feat/gestion-tareas-04-task-service | TaskService + tests |
| 5 | feat/gestion-tareas-05-infrastructure | EF, repos, JWT, BCrypt |
| 6 | feat/gestion-tareas-06-api | Controllers, middleware |
| 7 | feat/gestion-tareas-07-db-init | EF migrations |
| 8 | feat/gestion-tareas-08-cicd | GitHub Actions pipeline |
| 9 | feat/gestion-tareas-09-angular-scaffold | Angular scaffold |
| 10 | feat/gestion-tareas-10-auth-ui | Login, register |
| 11 | feat/gestion-tareas-11-task-ui | Task list, form, detail |
| 12 | feat/gestion-tareas-12-docker | docker-compose.yml |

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