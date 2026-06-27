# Task Manager — Full Stack

ASP.NET Core 8 / Angular 20 / SQL Server / Docker.

## Stack

| Layer | Technology |
|---|---|
| Backend | ASP.NET Core 8, EF Core 8, JWT (HMAC-SHA256), BCrypt |
| Frontend | Angular 20 standalone, lazy routes, NgRx SignalStore |
| Database | SQL Server 2022 |
| Auth | OWASP-compliant passwords, JWT 24h |
| CI/CD | Jenkins Pipeline: CI + Docker build (CD pendiente de configuración de servidor) |

## Architecture

```
┌─────────────────────────────┐     ┌──────────────┐
│     Angular 20 SPA          │────▶│  nginx       │
│     (port 4200)             │     │  reverse     │
│                             │     │  proxy       │
│  Lazy-loaded features:      │     │  (port 80)   │
│  • /auth (login, register)  │     └──────┬───────┘
│  • /tasks (list, form,      │            │
│    detail)                  │            │ /api/*
└─────────────────────────────┘            ▼
                                      ┌──────────────┐
┌─────────────────────────────┐       │  ASP.NET     │
│     Docker network          │──────▶│  Core 8 API  │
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

## Test User (Development)

On first startup with `ASPNETCORE_ENVIRONMENT=Development`, a seed user is created automatically:

| Email | Password |
|---|---|
| demo@biometria.com | Demo1234! |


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

**Query the DB** (SQL Server running in Docker):

Terminal:
```bash
docker compose exec db /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" \
  -d TaskManagerDb -C
``` 

or

GUI: [Azure Data Studio](https://learn.microsoft.com/en-us/azure-data-studio/download-azure-data-studio) → connect to `localhost,1433`, user `sa`, password from `.env`, database `TaskManagerDb`.



Tables: `Users`, `Tasks`, `TaskStateChanges`, `TaskDeleteLogs`.

### Frontend

```bash
cd frontend
npm install
ng serve
# E2E tests (requires backend on :5000 and frontend on :4200)
npm run e2e
```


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

### CI/CD — Jenkins (local)

**CI (done):** Build backend → Test → Build frontend → Docker build

**CD (not implemented):** Tag images → Push to registry → SSH to server → Pull & restart

*CD is not implemented due to infrastructure requirements. See [Technical Decisions → Why CI with Jenkins but no CD?](#why-ci-with-jenkins-but-no-cd) for rationale.*

```bash
docker compose -f docker-compose.jenkins.yml up --build -d
# Access Jenkins at http://localhost:8080
# Initial admin password:
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

Requires Docker. Sets up Jenkins with DinD (Docker-in-Docker) agent for running pipeline stages.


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

Jenkinsfile            # Jenkins declarative pipeline
openspec/                # SDD artifacts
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

**Code-First**: entity classes in `Domain/Entities/` are the source of truth. EF Core reads them and generates the SQL to create/update tables. No manual schema scripts needed — changes to entities generate new migration files.

### Why CI with Jenkins but no CD? {#why-ci-with-jenkins-but-no-cd}
CI (build + test + docker images) is fully automated with Jenkins. CD (deploy) requires additional infrastructure not available in this environment: a Docker registry (Docker Hub, GHCR, etc.) to push images, SSH access to a production host, and credentials configured in Jenkins. CD steps are documented in the CI/CD section above.
