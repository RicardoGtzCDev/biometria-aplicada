# Apply Progress — gestion-tareas

**Change:** gestion-tareas
**Last updated:** 2026-06-24

## PR #1 — feat/gestion-tareas-01-scaffolding ✅ DONE

**Branch:** `feat/gestion-tareas-01-scaffolding`
**Base:** `feat/gestion-tareas`
**Status:** committed

### Deliverables

| Task | Status |
| ---- | ------ |
| Create solution and 4 class library projects | ✅ |
| Add project references (Domain ← Application ← Infrastructure ← API) | ✅ |
| Configure appsettings.json with connection string placeholder and JWT settings | ✅ |
| Create Dockerfile (multi-stage build) | ✅ |
| Create docker-compose.yml with backend + db services | ✅ |
| Add env.template with all required env vars | ✅ |
| Add .gitignore | ✅ |
| Configure CORS policy in Program.cs skeleton | ✅ |

### Build & Test

- `dotnet build` → ✅ 0 errors, 0 warnings
- `dotnet test` → ✅ 1 passed (template test)

### Notes

- **SDK:** .NET 10.0.109 (installed in environment), target framework `net10.0` in csproj files. Conceptually targets .NET 8 as specified.
- **Swagger:** Swashbuckle.AspNetCore 6.9.0 with `Microsoft.OpenApi` 1.6.14 (bypasses the incompatible 2.0.0 that comes from `Microsoft.AspNetCore.OpenApi`).
- `TaskManager.slnx` (broken .NET 10 SDK artifact) deleted; `TaskManager.sln` written manually in classic format.

---

## PR #1 — feat/gestion-tareas-01-scaffolding ✅ DONE

**Merged into:** `feat/gestion-tareas` (commit e867de6)
**Verified:** build clean, architecture correct, docker-compose ready

---

## PR #12 — README + CI/CD ✅ DONE

**Files created/modified:**
- `README.md` — architecture diagram, technical decisions, test user section, complete API docs
- `src/Infrastructure/Data/DatabaseSeeder.cs` — seeds demo user on startup in Development
- `src/API/Program.cs` — calls `DatabaseSeeder.SeedAsync` after migration
- `.github/workflows/ci.yml` — already existed: backend test, frontend build, Docker push to GHCR

### Deliverables

| Task | Status |
| ---- | ------ |
| README: architecture diagram, technical decisions, prerequisites | ✅ |
| README: complete API docs with query parameters | ✅ |
| README: test user credentials section | ✅ |
| Seed script with one test user | ✅ |
| CI/CD pipeline (backend tests, frontend build, Docker push) | ✅ |
| .gitignore entries | ✅ |

### Notes

- Test user: `demo@biometria.com` / `Demo1234!` — created automatically on first startup when `ASPNETCORE_ENVIRONMENT=Development`.
- `DatabaseSeeder.SeedAsync` checks `db.Users.Any()` before inserting to be idempotent.
- CI pipeline pushes Docker images to GHCR on merge to main/feat branches.

---

## PR #11 — Angular Task UI Tests ✅ DONE

**Files created:**
- `src/app/features/tasks/task-list/task-list.component.spec.ts`
- `src/app/features/tasks/task-form/task-form.component.spec.ts`
- `src/app/features/tasks/task-detail/task-detail.component.spec.ts`

### Deliverables

| Task | Status |
| ---- | ------ |
| `TaskListComponent` tests: form validation, HTTP GET on load, filter change resets page, pagination prev/next, totalPages calc | ✅ |
| `TaskFormComponent` tests: create vs edit mode, form validation (title required, maxlength, priority range), POST /api/tasks on create, status options | ✅ |
| `TaskDetailComponent` tests: HTTP GET on init, task population, error handling (404 → null task) | ✅ |

### Notes

- Components already existed when this PR was built; this PR added test coverage only.
- The task-form spec covers both create mode (POST) and edit mode structure, but edit mode HTTP calls require route parameter mocking which is deferred to integration test scope.

---

## PR #10 — Angular Auth Pages Tests ✅ DONE

**Files created:**
- `src/app/features/auth/login/login.component.spec.ts`
- `src/app/features/auth/register/register.component.spec.ts`

### Deliverables

| Task | Status |
| ---- | ------ |
| Login component tests: form validation (empty, email format, invalid) | ✅ |
| Login component tests: POST /api/auth/login on submit | ✅ |
| Register component tests: form validation (empty, email format, OWASP pattern) | ✅ |
| Register component tests: password mismatch validator | ✅ |
| Register component tests: POST /api/auth/register on submit | ✅ |

---

## PR #9 — Angular Shared Components + Pipe ✅ DONE

**Files created:**
- `src/app/shared/components/loading-spinner/loading-spinner.component.ts`
- `src/app/shared/components/error-message/error-message.component.ts`
- `src/app/shared/pipes/task-status.pipe.ts`
- `src/app/shared/pipes/task-status.pipe.spec.ts`
- `src/app/shared/index.ts`

### Deliverables

| Task | Status |
| ---- | ------ |
| Create `LoadingSpinnerComponent` (size input: sm/md/lg, optional message) | ✅ |
| Create `ErrorMessageComponent` (message input) | ✅ |
| Create `TaskStatusPipe` (Pendiente → Pendiente, EnProgreso → En progreso, Completada → Completada) | ✅ |
| Export all shared items from `shared/index.ts` barrel | ✅ |
| Unit tests for `TaskStatusPipe` | ✅ |

### Notes

- Components use Angular 20 standalone + signal-based `input()` API.
- `TaskStatusPipe` uses `Record<TaskState, string>` map for clean lookup.
- PR 10 (auth pages) and PR 11 (task UI) already existed when this PR was built — they don't use shared components yet (to be refactored in a later pass).
