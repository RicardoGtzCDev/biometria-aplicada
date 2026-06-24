# SDD Proposal — gestion-tareas

**Change:** gestion-tareas
**Author:** el Gentleman orchestrator
**Date:** 2026-06-24
**Phase:** proposal

---

## Problem Statement

Practice exercise: build a full-stack web application for personal task/incident management. The user needs a REST API and a web UI that supports CRUD, filtering, soft-delete with audit metadata, JWT authentication, and Docker deployment.

---

## Scope

### In (confirmed for MVP)

**Backend (C# / .NET 8 / ASP.NET Core Web API)**
- CRUD operations: Create, Read (by ID), Update, Delete (soft)
- List with pagination (default page size: 10)
- Filter by `status` and `priority` on list endpoint
- Filter by `title` / `description` (text search) on list endpoint
- State transition metadata log (every status change logged to a metadata table)
- Authentication: register + login with email/password
- JWT Bearer token session management
- OWASP-compliant password policy on registration
- Clean Architecture (Domain / Application / Infrastructure / API layers)
- Entity Framework Core + SQL Server
- Swagger/OpenAPI documentation
- Docker + docker-compose

**Frontend (Angular v20 + TypeScript)**
- Task list view with pagination controls
- Filter bar: selects for status/priority, text inputs for title/description
- Task creation and edit via modal form
- Delete confirmation dialog (soft delete)
- HTTP service layer with loading and error states
- Proper component/service/module separation (Angular conventions)
- Dockerized

**General**
- README with architecture, tech stack, decisions, and run instructions
- Environment variables for sensitive configuration
- Unit tests for backend business logic
- Basic CI/CD pipeline (GitHub Actions)

### Out (deferred)

- Hardcoded single-user mode — full auth included
- Advanced RBAC / roles
- Real-time / WebSocket updates
- Task comments / attachments
- Export / reporting
- Multiple languages (i18n)

---

## Gherkin Scenarios

### Feature: Task Management

```
Scenario: Create task with required title
  Given the user is authenticated
  When the user submits a task with title "Revisar código" and no description
  Then the task is created with status "Pendiente", priority 3
  And the task appears in the task list

Scenario: Create task with empty title fails validation
  Given the user is authenticated
  When the user submits a task with an empty title
  Then the API returns 400 Bad Request with validation error "Title is required"
  And the task is NOT created

Scenario: List all tasks with pagination
  Given the user is authenticated
  And there are 15 tasks in the system
  When the user requests the task list (page 1, size 10)
  Then the response returns 10 tasks and total_count = 15

Scenario: Filter tasks by status
  Given the user is authenticated
  And there are tasks with statuses "Pendiente", "En Progreso", "Completada"
  When the user filters by status "Pendiente"
  Then only tasks with status "Pendiente" are returned

Scenario: Filter tasks by priority
  Given the user is authenticated
  And there are tasks with priorities 1 through 5
  When the user filters by priority 1
  Then only tasks with priority 1 are returned

Scenario: Search tasks by title text
  Given the user is authenticated
  And there are tasks with titles "Reportar bug", "Deploy", "Code review"
  When the user searches by title "bug"
  Then only tasks matching "bug" in title are returned

Scenario: Update task via modal
  Given the user is authenticated
  And a task with title "Old title" exists
  When the user opens the edit modal for that task
  And changes the title to "New title"
  And submits the form
  Then the task is updated with the new title
  And the updated_at timestamp is refreshed

Scenario: Delete task with confirmation (soft delete)
  Given the user is authenticated
  And a task exists in the system
  When the user clicks delete and confirms
  Then the task is soft-deleted (is_deleted = true, deleted_at set)
  And the task no longer appears in the active task list

Scenario: State transitions are free
  Given the user is authenticated
  And a task with status "Completada" exists
  When the user changes status to "Pendiente"
  Then the task status is updated to "Pendiente"
  And a metadata record is created tracking the transition

Scenario: Task metadata log records every state change
  Given the user is authenticated
  And a task exists in the system
  When the task status changes from "Pendiente" to "En Progreso"
  Then a metadata record is created with: task_id, old_status, new_status, changed_at, changed_by_user_id
```

### Feature: Authentication

```
Scenario: Register new user
  Given no user with email "test@mail.com" exists
  When the user registers with email "test@mail.com" and password "SecurePass123!"
  Then the user account is created
  And the API returns 201 Created

Scenario: Register with weak password fails OWASP compliance
  Given no user with email "test@mail.com" exists
  When the user registers with email "test@mail.com" and password "123"
  Then the API returns 400 Bad Request
  And the error mentions OWASP compliance requirements

Scenario: Login with valid credentials returns JWT
  Given a registered user with email "test@mail.com" and password "SecurePass123!"
  When the user logs in with those credentials
  Then the API returns 200 OK with a valid JWT token

Scenario: Login with wrong password fails
  Given a registered user with email "test@mail.com" and password "SecurePass123!"
  When the user logs in with wrong password
  Then the API returns 401 Unauthorized

Scenario: Unauthenticated request to task endpoints is rejected
  Given no valid JWT token is present
  When the user requests any task endpoint
  Then the API returns 401 Unauthorized
```

---

## Acceptance Criteria

1. `POST /api/tasks` creates a task, returns 201 with the created task.
2. `GET /api/tasks` returns paginated list with `total_count`, `page`, `page_size` in response.
3. `GET /api/tasks?status=X` returns only tasks matching status.
4. `GET /api/tasks?priority=X` returns only tasks matching priority.
5. `GET /api/tasks?title=X` performs partial text match on title.
6. `PUT /api/tasks/{id}` updates the task and refreshes `updated_at`.
7. `DELETE /api/tasks/{id}` sets `is_deleted = true` and `deleted_at`, task disappears from list.
8. Every status change creates a record in `TaskStateChange` metadata table.
9. `POST /api/auth/register` enforces OWASP password policy.
10. `POST /api/auth/login` returns JWT on valid credentials.
11. All `/api/tasks/*` endpoints return 401 when no valid JWT is provided.
12. Swagger UI is accessible at `/swagger`.
13. `docker-compose up` starts backend and frontend containers.
14. Unit tests cover domain/application layer business rules.

---

## Constraints & Non-Goals

- **Stack:** C# / ASP.NET Core, EF Core, SQL Server, React + TypeScript. No substitute stack.
- **Architecture:** Clean Architecture — not "onion" naming, actual layer separation with Dependency Inversion.
- **Auth:** JWT only. No third-party identity providers for MVP.
- **Database:** SQL Server (localdb acceptable for dev). No SQLite, PostgreSQL, or in-memory replacement.
- **No real-time, no roles, no attachments, no export.**

### Future Considerations (deferred refactors)

- **7-Layer UI System** — restructure Angular file layout to 7-layer architecture (not in MVP scope)
- **Design System** — integrate Radix UI primitives + NG-ZORRO component library (not in MVP scope)

---

## Risks

| Risk | Likelihood | Impact | Mitigation |
| ---- | ---------- | ------ | ---------- |
| SQL Server container config on Linux/macOS | medium | medium | Provide both docker-compose and localdev instructions |
| EF Core migrations in CI/CD | medium | medium | Include migration seed script in deliverables |
| Frontend Docker build time on limited hardware | low | low | Keep React build simple, no SSR |

---

## Decision Log

| # | Decision | Rationale |
| - | -------- | --------- |
| 1 | Angular v20 for frontend | Specified by user; Angular v20 has stable signals, standalone components, and excellent TypeScript integration |
| 2 | Pagination on API, not on frontend | Keeps the backend the source of truth; makes filtering + pagination composable |
| 3 | Soft delete + metadata log combined | Single metadata table covers both deletion audit and state transitions |
| 4 | OWASP password policy enforced at registration | Security is a stated requirement; validate at the gate |
| 5 | Clean Architecture over simple layered | Exercise requires demonstrable SOLID; layered alone doesn't prove it |
| 6 | Docker + docker-compose included | Both are listed as "deseable" but straightforward to include in MVP scope |
| 7 | Angular v20, Radix UI + NG-ZORRO deferred | Design system adoption planned as a later refactor, not MVP scope |
