# Task Manager — Full Stack

.NET 8 / Angular 20 / SQL Server / Docker.

## Stack

| Layer | Technology |
|---|---|
| Backend | ASP.NET Core 8, EF Core 8, JWT (HMAC-SHA256), BCrypt |
| Frontend | Angular 20 standalone, lazy routes |
| Database | SQL Server 2022 |
| Auth | OWASP-compliant passwords, JWT 24h |
| CI/CD | GitHub Actions |

## Quick Start (Docker)

```bash
cp backend/env.template .env
# Edit .env — set MSSQL_SA_PASSWORD and JWT_SECRET

docker compose up --build
```

- API: http://localhost:5000
- Swagger: http://localhost:5000/swagger
- Frontend: http://localhost:4200

## Development (local)

### Backend

```bash
cd backend
cp env.template .env   # fill in values
dotnet restore
dotnet build
docker compose up db  # SQL Server container
dotnet run --project src/API
```

### Frontend

```bash
cd frontend
cp env.template .env
npm install
npm start
```

## Project Structure

```
backend/
  src/
    Domain/          # Entities, enums
    Application/     # DTOs, interfaces, services, exceptions
    Infrastructure/  # EF Core, repositories, JWT, BCrypt
    API/             # Controllers, middleware, Program.cs
  tests/
    Application.UnitTests/

frontend/
  src/app/
    core/            # Services, guards, interceptors
    features/        # Auth, Tasks (lazy-loaded)
    shared/          # Models

openspec/            # SDD artifacts
.github/workflows/   # CI/CD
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
| PUT | /api/tasks/:id | Yes | Update task |
| DELETE | /api/tasks/:id | Yes | Soft-delete task |
